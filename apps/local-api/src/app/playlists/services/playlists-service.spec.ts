import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PlaylistsService } from './playlists-service';

/**
 * Writes a playlist file with the given title into the directory.
 */
function writePlaylist(dir: string, file: string, title: string): void {
   fs.writeFileSync(
      path.join(dir, file),
      JSON.stringify({ playlistTitle: title, songs: [], image: '' })
   );
}

describe('PlaylistsService.getList', () => {
   let dir: string;
   let service: PlaylistsService;

   beforeEach(() => {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'playlists-')) + path.sep;
      service = new PlaylistsService();
      service['path'] = dir;
   });

   afterEach(() => {
      fs.rmSync(dir, { recursive: true, force: true });
   });

   it('returns cached playlists when no file changed', async () => {
      writePlaylist(dir, 'a.bplist', 'A');

      const [first] = await service.getList();
      const [second] = await service.getList();

      expect(second).toBe(first);
   });

   it('reads a playlist again after it is rewritten in place', async () => {
      writePlaylist(dir, 'a.bplist', 'A');
      await service.getList();

      writePlaylist(dir, 'a.bplist', 'A changed');
      const later = new Date(Date.now() + 2000);
      fs.utimesSync(path.join(dir, 'a.bplist'), later, later);

      const [playlist] = await service.getList();

      expect(playlist.playlistTitle).toBe('A changed');
   });

   it('drops deleted playlists and adds new ones', async () => {
      writePlaylist(dir, 'a.bplist', 'A');
      await service.getList();

      fs.unlinkSync(path.join(dir, 'a.bplist'));
      writePlaylist(dir, 'b.bplist', 'B');

      const list = await service.getList();

      expect(list.map((it) => it.playlistTitle)).toEqual(['B']);
   });
});
