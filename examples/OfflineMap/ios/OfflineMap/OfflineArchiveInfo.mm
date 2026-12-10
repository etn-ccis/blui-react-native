#import <Foundation/Foundation.h>
#import <React/RCTBridgeModule.h>
#import <React/RCTInvalidating.h>

@interface OfflineArchiveInfoRequest : NSObject <NSURLSessionDataDelegate>
@property(nonatomic, copy) RCTPromiseResolveBlock resolve;
@property(nonatomic, copy) RCTPromiseRejectBlock reject;
@property(nonatomic, strong) NSURL *url;
@property(nonatomic, strong) NSURLSession *session;
@property(nonatomic, strong) NSMutableData *header;
@property(atomic) BOOL finished;
@property(nonatomic) BOOL scoped;
- (void)complete:(NSData *)data error:(NSError *)error;
- (void)releaseAccess;
@end

static NSError *InfoError(NSString *message) {
  return [NSError errorWithDomain:@"OfflineArchiveInfo" code:1 userInfo:@{NSLocalizedDescriptionKey: message}];
}

@implementation OfflineArchiveInfoRequest
- (void)complete:(NSData *)data error:(NSError *)error {
  @synchronized(self) {
    if (self.finished) return;
    self.finished = YES;
  }
  [self.session invalidateAndCancel];
  if (error) {
    [self releaseAccess];
    self.reject(@"E_ARCHIVE_INFO", error.localizedDescription, error);
  } else {
    self.resolve(@{@"url": self.url.absoluteString, @"header": [data base64EncodedStringWithOptions:0]});
  }
}
- (void)releaseAccess {
  @synchronized(self) {
    if (self.scoped) {
      [self.url stopAccessingSecurityScopedResource];
      self.scoped = NO;
    }
  }
}
- (void)URLSession:(NSURLSession *)session dataTask:(NSURLSessionDataTask *)task
 didReceiveResponse:(NSURLResponse *)response
 completionHandler:(void (^)(NSURLSessionResponseDisposition))completionHandler {
  NSHTTPURLResponse *http = [response isKindOfClass:NSHTTPURLResponse.class] ? (NSHTTPURLResponse *)response : nil;
  NSString *range = [http valueForHTTPHeaderField:@"Content-Range"] ?: @"";
  NSString *encoding = [http valueForHTTPHeaderField:@"Content-Encoding"];
  NSRegularExpression *pattern = [NSRegularExpression regularExpressionWithPattern:@"^bytes 0-126/([0-9]+)$" options:0 error:nil];
  NSTextCheckingResult *match = [pattern firstMatchInString:range options:0 range:NSMakeRange(0, range.length)];
  BOOL valid = match && [[range substringWithRange:[match rangeAtIndex:1]] longLongValue] >= 127;
  if (http.statusCode != 206 || !valid || (encoding && ![encoding.lowercaseString isEqualToString:@"identity"])) {
    completionHandler(NSURLSessionResponseCancel);
    [self complete:nil error:InfoError(@"Archive URL must return an uncompressed HTTP 206 range; no full download is performed.")];
    return;
  }
  self.header = [NSMutableData dataWithCapacity:127];
  completionHandler(NSURLSessionResponseAllow);
}
- (void)URLSession:(NSURLSession *)session dataTask:(NSURLSessionDataTask *)task didReceiveData:(NSData *)data {
  if (self.header.length + data.length > 127) {
    [self complete:nil error:InfoError(@"Archive server returned more than the requested header.")];
    return;
  }
  [self.header appendData:data];
}
- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task didCompleteWithError:(NSError *)error {
  if (!error && self.header.length != 127) error = InfoError(@"Archive is shorter than the PMTiles header.");
  [self complete:self.header error:error];
}
@end

@interface OfflineArchiveInfo : NSObject <RCTBridgeModule, RCTInvalidating>
@property(nonatomic, strong) NSMutableDictionary<NSString *, OfflineArchiveInfoRequest *> *requests;
@end

@implementation OfflineArchiveInfo
RCT_EXPORT_MODULE();
+ (BOOL)requiresMainQueueSetup { return NO; }
- (instancetype)init {
  if ((self = [super init])) _requests = [NSMutableDictionary new];
  return self;
}
RCT_EXPORT_METHOD(getInfo:(NSString *)location id:(NSString *)identifier
                  resolver:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject) {
  OfflineArchiveInfoRequest *request = [OfflineArchiveInfoRequest new];
  request.resolve = resolve;
  request.reject = reject;
  request.url = [NSURL URLWithString:location];
  if ([request.url.scheme isEqualToString:@"app"]) {
    NSURL *documents = [[[NSFileManager defaultManager] URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask] firstObject];
    NSURL *documentArchive = [[documents URLByAppendingPathComponent:@"offline-map"] URLByAppendingPathComponent:request.url.lastPathComponent];
    request.url = [[NSFileManager defaultManager] fileExistsAtPath:documentArchive.path]
      ? documentArchive
      : [[NSBundle mainBundle] URLForResource:request.url.lastPathComponent.stringByDeletingPathExtension
                                      withExtension:request.url.pathExtension
                                       subdirectory:@"offline-map"];
  }
  @synchronized(self.requests) { self.requests[identifier] = request; }
  if (request.url.isFileURL) {
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
      @synchronized(request) {
        if (request.finished) return;
        request.scoped = [request.url startAccessingSecurityScopedResource];
      }
      NSError *error = nil;
      NSFileHandle *file = [NSFileHandle fileHandleForReadingFromURL:request.url error:&error];
      NSData *header = file ? [file readDataUpToLength:127 error:&error] : nil;
      [file closeAndReturnError:nil];
      if (!error && header.length != 127) error = InfoError(@"Archive is shorter than the PMTiles header.");
      [request complete:header error:error];
    });
  } else if ([request.url.scheme isEqualToString:@"http"] || [request.url.scheme isEqualToString:@"https"]) {
    NSMutableURLRequest *http = [NSMutableURLRequest requestWithURL:request.url
      cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:4];
    [http setValue:@"bytes=0-126" forHTTPHeaderField:@"Range"];
    [http setValue:@"identity" forHTTPHeaderField:@"Accept-Encoding"];
    request.session = [NSURLSession sessionWithConfiguration:NSURLSessionConfiguration.ephemeralSessionConfiguration
                                                   delegate:request delegateQueue:nil];
    [[request.session dataTaskWithRequest:http] resume];
  } else {
    [request complete:nil error:InfoError(@"Unsupported archive URI.")];
  }
}
RCT_EXPORT_METHOD(release:(NSString *)identifier) {
  OfflineArchiveInfoRequest *request;
  @synchronized(self.requests) {
    request = self.requests[identifier];
    [self.requests removeObjectForKey:identifier];
  }
  [request complete:nil error:InfoError(@"Archive preparation cancelled.")];
  [request releaseAccess];
}
- (void)invalidate {
  NSArray<NSString *> *keys;
  @synchronized(self.requests) { keys = self.requests.allKeys; }
  for (NSString *key in keys) [self release:key];
}
@end
