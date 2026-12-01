// node port-free.mjs <port>: ends with an error when a server holds the port on this computer. The browser suite asks before
// it builds, because a build would change the files of a run that is testing them.
import { createServer } from 'node:net';

const port = Number(process.argv[2]);
for (const host of ['127.0.0.1', '::1']) {
  const server = createServer();
  server.once('error', ({ code, message }) => {
    // This computer has no such address, as in a container without IPv6.
    if (code === 'EADDRNOTAVAIL' || code === 'EAFNOSUPPORT') return;
    console.error(code === 'EADDRINUSE' ? `Port ${port} is taken on ${host}, probably by another test run or a preview. Nothing was built or tested.` : message);
    process.exitCode = 1;
  });
  server.listen(port, host, () => server.close());
}
