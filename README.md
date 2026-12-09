# Go

## Project structure

- `frontend/` — the Vite application.
- `contract/` — the Foundry project, with contracts in `src/`, tests in `test/`, scripts in `script/`, and dependencies in `lib/`.

## Frontend

From the repository root, install dependencies with `npm ci` and start the development server with `npm run dev`. Run `npm run build` to build the frontend.

The 9×9 board and move history are visible without a wallet. An injected Ethereum wallet is required to play. Players choose an available seat after connecting their wallet; Gwei and ENS reverse names are looked up on Ethereum mainnet, with Gwei taking priority. Games are saved in the current browser's localStorage. The wallet connection is real, but moves remain local: no contract is connected, no transactions are sent, and no blockchain events are displayed. Captures, the suicide rule, and simple ko are implemented; scoring and game completion are not.

## Contracts

`contract/` is a single [Foundry](https://getfoundry.sh/) project. Add contracts to `contract/src/` and tests to `contract/test/`, then run `forge build` and `forge test` from `contract/`. Add Foundry dependencies under `contract/lib/` as needed.
