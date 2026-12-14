// Sends the time every 50 ms. How late a tick arrives on the page is how long a click would have waited.
setInterval(() => self.postMessage(performance.timeOrigin + performance.now()), 50);
