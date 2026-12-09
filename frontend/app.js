import { createConfig, http, connect, reconnect, getAccount, watchAccount, getEnsName, injected, disconnect } from '@wagmi/core';
import { mainnet } from '@wagmi/core/chains';

const config = createConfig({ chains: [mainnet], connectors: [injected()], transports: { [mainnet.id]: http() } });
const names = new Map();
const GWEI_RESOLVER = '0xD658131FFB6D732335d37f199374289F1b31564F';
const SIZE=9, KEY='intersection-go-9-v1';
const $=id=>document.getElementById(id);
let saved={}; try { saved=JSON.parse(localStorage.getItem(KEY)||'{}'); } catch {}
let games=saved.games||{}, current=saved.current, account=null;
const randomId=()=>{let id; do{id=String(Math.floor(100000+Math.random()*900000))}while(games[id]);return id};
function makeGame(){const id=randomId();games[id]={board:Array(SIZE*SIZE).fill(0),moves:[],turn:1,previous:null};current=id;save();render()}
function save(){try{localStorage.setItem(KEY,JSON.stringify({games,current}))}catch{}}
if(!current||!games[current]){current=randomId();games[current]={board:Array(SIZE*SIZE).fill(0),moves:[],turn:1,previous:null};save()}
const coords=i=>'ABCDEFGHJ'[i%SIZE]+(SIZE-Math.floor(i/SIZE));
function neighbors(i){const x=i%SIZE,y=Math.floor(i/SIZE),a=[];if(x>0)a.push(i-1);if(x<SIZE-1)a.push(i+1);if(y>0)a.push(i-SIZE);if(y<SIZE-1)a.push(i+SIZE);return a}
function group(board,start){const color=board[start],seen=new Set([start]),stack=[start];let liberties=false;while(stack.length){for(const n of neighbors(stack.pop())){if(!board[n])liberties=true;else if(board[n]===color&&!seen.has(n)){seen.add(n);stack.push(n)}}}return {stones:[...seen],liberties}}
function play(i){if(!account){$('walletMessage').textContent='Connect a wallet to play.';return}const g=games[current];if(g.board[i])return;g.players ||= [null, null];const playerIndex=g.turn-1;if(!g.players[playerIndex]){ $('walletMessage').textContent='Take the current player’s seat before playing.';return }if(g.players[playerIndex].toLowerCase()!==account.toLowerCase()){ $('walletMessage').textContent='This turn belongs to the other player.';return }if(g.players[1-playerIndex]?.toLowerCase()===account.toLowerCase()){ $('walletMessage').textContent='Each player must use a different wallet.';return }const next=g.board.slice(),color=g.turn;next[i]=color;let captured=0;for(const n of neighbors(i)){if(next[n]&&next[n]!==color){const enemy=group(next,n);if(!enemy.liberties){captured+=enemy.stones.length;enemy.stones.forEach(p=>next[p]=0)}}}if(!group(next,i).liberties)return;if(g.previous&&next.join('')===g.previous)return;g.previous=g.board.join('');g.board=next;g.moves.push({point:i,color,captured,account,time:Date.now()});g.turn=3-color;save();render()}
function render(){const g=games[current];$('gameId').textContent='#'+current;[0,1].forEach(i=>renderPlayer(i,g.players?.[i]));$('turnText').textContent=g.turn===1?'Black':'White';$('turnStone').className='stone small '+(g.turn===1?'black':'white');const last=g.moves.at(-1)?.point;const board=$('board');board.replaceChildren();g.board.forEach((v,i)=>{const button=document.createElement('button');button.className='point '+(!v?'empty ':'')+([2,4,6].includes(i%SIZE)&&[2,4,6].includes(Math.floor(i/SIZE))?'star ':'')+(i===last?'last':'');button.setAttribute('role','gridcell');button.setAttribute('aria-label',coords(i)+(v?(v===1?', black stone':', white stone'):', empty'));if(v){const stone=document.createElement('span');stone.className='stone '+(v===1?'black':'white');button.append(stone)}button.onclick=()=>play(i);board.append(button)});const list=$('activityList');if(!g.moves.length){list.innerHTML='<div class="empty-state">No moves yet</div>';return}list.replaceChildren();[...g.moves].reverse().forEach((m,index)=>{const number=g.moves.length-index,entry=document.createElement('details');entry.className='entry';entry.innerHTML=`<summary><span class="stone ${m.color===1?'black':'white'}"></span><span class="entry-main"><strong>#${number} · ${m.color===1?'Black':'White'} · ${coords(m.point)}</strong><small>${m.hash || '—'}</small></span><span class="chevron">⌄</span></summary><div class="entry-detail"><div class="detail-label">Transaction</div><div>Not sent</div><div class="detail-label">Move data</div><div class="event">Game: ${current}<br>Player: ${m.account}<br>Position: ${coords(m.point)}<br>Stones captured: ${m.captured}</div></div>`;list.append(entry)})}
function renderPlayer(index, address){
  const element=$(index===0?'player1':'player2');
  const button=$(index===0?'join1':'join2');
  button.hidden=Boolean(address);
  if(!address){element.textContent='—';element.removeAttribute('title');return}
  element.textContent=names.get(address.toLowerCase()) || `${address.slice(0,6)}…${address.slice(-4)}`;
  element.title=address;
  const key=address.toLowerCase();
  if(!names.has(key)){
    names.set(key, null);
    Promise.allSettled([
      getEnsName(config,{address,chainId:mainnet.id,universalResolverAddress:GWEI_RESOLVER}),
      getEnsName(config,{address,chainId:mainnet.id})
    ]).then(([gwei,ens])=>{
      names.set(key,(gwei.status==='fulfilled' && gwei.value) || (ens.status==='fulfilled' && ens.value) || '');
      render();
    });
  }
}
function showAccount(address){account=address || null;$('walletButton').textContent=account?`${account.slice(0,6)}…${account.slice(-4)}`:'Connect wallet';$('disconnectButton').hidden=!account;if(account)$('walletMessage').textContent=''}
$('disconnectButton').onclick=async()=>{try{await disconnect(config);showAccount(null)}catch(error){$('walletMessage').textContent=error.shortMessage || error.message || 'Could not disconnect wallet.'}};
$('walletButton').onclick=async()=>{
  if(account)return;
  const button=$('walletButton');
  button.disabled=true;
  $('walletMessage').textContent='Waiting for your wallet. Check the extension for a connection request.';
  const timeout=setTimeout(()=>{if(!account)$('walletMessage').textContent='The wallet is taking too long to respond. Open or restart the wallet extension, then reload this page.'},8000);
  try{
    const connectors=config.connectors;
    let connector=connectors.find(item=>item.id!=='injected');
    if(!connector)connector=connectors.find(item=>item.id==='injected');
    if(!connector || !(await connector.getProvider())){
      $('walletMessage').textContent='No Ethereum wallet found. Install or enable a browser wallet and reload this page.';
      return;
    }
    const result=await connect(config,{connector});
    showAccount(result.accounts[0]);
  }catch(error){
    if(getAccount(config).address){showAccount(getAccount(config).address);return}
    const rejected=error.code===4001 || error.cause?.code===4001 || /reject|denied/i.test(error.message||'');
    $('walletMessage').textContent=rejected?'Connection rejected in the wallet.':`Could not connect wallet: ${error.shortMessage || error.message || 'Unknown error'}`;
  }finally{clearTimeout(timeout);button.disabled=false}
};
watchAccount(config,{onChange:state=>showAccount(state.address)});
reconnect(config).then(()=>showAccount(getAccount(config).address)).catch(()=>{});
function takeSeat(index){
  if(!account){$('walletMessage').textContent='Connect a wallet to take a seat.';return}
  const game=games[current];
  game.players ||= [null,null];
  if(game.players[index])return;
  if(game.players[1-index]?.toLowerCase()===account.toLowerCase()){$('walletMessage').textContent='Each player must use a different wallet.';return}
  game.players[index]=account;
  $('walletMessage').textContent='';
  save();render();
}
$('join1').onclick=()=>takeSeat(0);
$('join2').onclick=()=>takeSeat(1);
let pendingGameAction=null;
function confirmGameChange(action){pendingGameAction=action;$('currentGameNumber').textContent='#'+current;$('confirmDialog').showModal()}
function cancelGameChange(){pendingGameAction=null;$('confirmDialog').close()}
$('confirmDialog').addEventListener('cancel',()=>{pendingGameAction=null});
$('cancelConfirm').onclick=cancelGameChange;
$('cancelConfirmAction').onclick=cancelGameChange;
$('confirmForm').onsubmit=e=>{e.preventDefault();const action=pendingGameAction;pendingGameAction=null;$('confirmDialog').close();action?.()};
$('newGame').onclick=()=>confirmGameChange(makeGame);
$('openGame').onclick=()=>{$('dialogError').textContent='';$('gameInput').value='';$('gameDialog').showModal();$('gameInput').focus()};
$('closeDialog').onclick=()=>$('gameDialog').close();
$('gameForm').onsubmit=e=>{e.preventDefault();const id=$('gameInput').value.trim();if(!games[id]){$('dialogError').textContent='No game with this number was found in this browser.';return}if(id===current){$('gameDialog').close();return}$('gameDialog').close();confirmGameChange(()=>{current=id;save();render()})};
render();
