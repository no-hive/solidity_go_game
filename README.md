# Go

Install dependencies with `npm install`, then start the development server with `npm run dev`.

The 9×9 board and move history are visible without a wallet. An injected Ethereum wallet is required to play. Players choose an available seat after connecting their wallet; Gwei and ENS reverse names are looked up on Ethereum mainnet, with Gwei taking priority. Games are saved in the current browser's localStorage. The wallet connection is real, but moves remain local: no contract is connected, no transactions are sent, and no blockchain events are displayed. Captures, the suicide rule, and simple ko are implemented; scoring and game completion are not.
