import { action } from 'modulato'

// The live demo in the Server actions chapter. Server-only: the client gets
// a URL stub in place of this module.
export const hello = action(async ({ form }) => {
  const name = String(form.get('name') ?? '').trim()
  // A beat, so the `pending` state is visible in the demo.
  await new Promise((resolve) => setTimeout(resolve, 450))
  if (!name) throw new Error('A name, please.')
  if (name.length > 40) throw new Error('Shorter, please — 40 characters at most.')
  return { message: `Hello, ${name}. This came from the server.` }
})
