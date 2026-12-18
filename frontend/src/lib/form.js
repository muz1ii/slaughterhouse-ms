import { useState } from 'react';

// useForm({ name: '' }) -> [values, bind, set]; bind('name') gives value + onChange for an input
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const bind = name => ({ value: values[name] ?? '', onChange: e => setValues(v => ({ ...v, [name]: e.target.value })) });
  const set = patch => setValues(v => ({ ...v, ...(typeof patch === 'function' ? patch(v) : patch) }));
  return [values, bind, set];
}
