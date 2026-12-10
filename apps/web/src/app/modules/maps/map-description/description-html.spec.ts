import { prepareDescription } from './description-html';

describe('prepareDescription', () => {
   it('removes scripts, styles and event attributes', () => {
      const html = prepareDescription(
         'a<script>alert(1)</script><style>p{}</style><img src="https://x.io/i.png" onerror="alert(2)">'
      );

      expect(html).toBe('a<img src="https://x.io/i.png">');
   });

   it('removes URLs that are not http or https', () => {
      expect(prepareDescription('<a href="javascript:alert(1)">x</a>')).toBe(
         '<a target="_blank" rel="noopener noreferrer">x</a>'
      );
   });

   it('keeps links and images and opens links in a new tab', () => {
      expect(prepareDescription('<a href="https://x.io/p">p</a>')).toBe(
         '<a href="https://x.io/p" target="_blank" rel="noopener noreferrer">p</a>'
      );
   });

   it('turns plain URLs into links, keeps underscores and stops before ^', () => {
      expect(prepareDescription('see https://youtu.be/a_B-1?t=2^ end')).toBe(
         'see <a href="https://youtu.be/a_B-1?t=2" target="_blank" rel="noopener noreferrer">youtu.be</a>^ end'
      );
   });

   it('does not change URLs inside image and link attributes', () => {
      expect(prepareDescription('<img src="https://x.io/i.png">')).toBe(
         '<img src="https://x.io/i.png">'
      );
   });

   it('escapes text so that it cannot become markup', () => {
      expect(prepareDescription('1 &lt;b&gt; 2')).toBe('1 &lt;b&gt; 2');
   });
});
