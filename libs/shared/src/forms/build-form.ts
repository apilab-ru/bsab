export function buildForm<T extends object>(form: EventTarget): T {
   const data: T = {} as T;

   (form as HTMLFormElement).querySelectorAll('input').forEach((item) => {
      // @ts-expect-error -- dynamic key assignment on the form data object
      data[item.name] = item.value;
   });

   return data;
}
