import { createDetector } from '/detector.js';

let detector;
// Requests the content security policy stopped, such as the library's usage metrics.
const blocked = [];
self.addEventListener('securitypolicyviolation', (event) => blocked.push(event.blockedURI));

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      detector = await createDetector(data.delegate, data.useModule);
      self.postMessage({ type: 'loaded', loadMs: detector.loadMs });
    } else if (data.type === 'frame') {
      const result = detector.detect(data.bitmap, data.timestamp);
      data.bitmap.close();
      self.postMessage({ type: 'result', ...result });
    } else if (data.type === 'close') {
      detector.close();
      await new Promise((resolve) => setTimeout(resolve, 300));
      self.postMessage({ type: 'closed', blocked });
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: String(error) });
  }
};
