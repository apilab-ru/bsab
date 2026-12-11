export function prepareUrlParams(params: object): string {
   return Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
}
