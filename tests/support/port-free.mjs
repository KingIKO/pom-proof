// node port-free.mjs <port>: ends with an error when a server holds the port on this computer. The browser suite asks before
// it builds, because a build would change the files of a run that is testing them.
import { createServer } from 'node:net';

const port = Number(process.argv[2]);
const server = createServer();
server.once('error', () => {
  console.error(`Port ${port} is taken, probably by another test run or a preview. Nothing was built or tested.`);
  process.exitCode = 1;
});
server.listen(port, 'localhost', () => server.close());
