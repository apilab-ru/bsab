import { linkDescription } from './link-description';

describe('linkDescription', () => {
   it('keeps underscores and stops before characters that are not in the URL set', () => {
      expect(linkDescription('see https://youtu.be/a_B-1?t=2] end')).toBe(
         'see <a href="https://youtu.be/a_B-1?t=2" target="_blank">youtu.be</a>] end'
      );
   });

   it('does not include [ \\ ] ^ or backtick at the end of a link', () => {
      expect(linkDescription('(http://site.com/x^`)')).toBe(
         '(<a href="http://site.com/x" target="_blank">site.com</a>^`)'
      );
   });
});
