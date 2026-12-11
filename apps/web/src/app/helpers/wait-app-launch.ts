const LAUNCH_TIMEOUT_MS = 2000;

/**
 * Tells if a link with a custom scheme started an application. Call it on the click on the link.
 *
 * The browser does not report a scheme without a handler. When a handler exists, the page loses the focus to the
 * application or to the confirmation of the browser.
 */
export function waitAppLaunch(): Promise<boolean> {
   return new Promise((resolve) => {
      const finish = (isLaunched: boolean) => {
         clearTimeout(timer);
         window.removeEventListener('blur', onLeave);
         document.removeEventListener('visibilitychange', onLeave);
         resolve(isLaunched);
      };
      const onLeave = () => finish(true);
      const timer = setTimeout(() => finish(false), LAUNCH_TIMEOUT_MS);

      window.addEventListener('blur', onLeave);
      document.addEventListener('visibilitychange', onLeave);
   });
}
