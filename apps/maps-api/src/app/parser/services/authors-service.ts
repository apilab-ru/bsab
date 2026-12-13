import { Injectable } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { AuthorEntity } from '../entites/author.entity';
import { Author } from '../interfaces/beatsaver';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { cleanText } from './beat-saver-convert';

@Injectable()
export class AuthorsService {
   private repository: Repository<AuthorEntity>;

   constructor(connection: Connection, private errorsService: ErrorsService) {
      this.repository = connection.getRepository(AuthorEntity);
   }

   pushAuthor(author: Author): Promise<void> {
      return this.repository
         .findOneBy({
            id: author.id,
         })
         .then((res) => {
            if (!res) {
               const { id, name, hash, avatar, curator } = author;

               this.repository
                  .upsert(
                     [
                        {
                           id,
                           name: cleanText(name),
                           hash,
                           avatar,
                           curator,
                        },
                     ],
                     ['id']
                  )
                  .then(() => undefined)
                  .catch((error) => {
                     this.errorsService.addError(error, author);
                  });
            }
         });
   }
}
