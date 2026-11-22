export function buildForm<T extends Record<string, any>>(form: any): T {
   const data: T = {} as T;

   (form as HTMLFormElement).querySelectorAll('input').forEach((item) => {
      // @ts-expect-error -- dynamic key assignment on the form data object
      data[item.name] = item.value;
   });

   return data;
}
