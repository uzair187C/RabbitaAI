// One JSON object per line, in the shape Cloud Logging understands.
// Never pass message text, addresses, phone numbers or tokens to these functions.
const enabled = !process.env.NODE_TEST_CONTEXT; // Quiet under `node --test`.

function write(severity, message, fields = {}) {
  if (!enabled) return;
  const { err, ...rest } = fields;
  const entry = { severity, message, time: new Date().toISOString(), ...rest };
  if (err) entry.error = { name: err.name, message: err.message, stack: err.stack };
  const line = JSON.stringify(entry);
  if (severity === 'ERROR') console.error(line);
  else console.log(line);
}

export const logger = {
  info: (message, fields) => write('INFO', message, fields),
  warn: (message, fields) => write('WARNING', message, fields),
  error: (message, fields) => write('ERROR', message, fields),
};
