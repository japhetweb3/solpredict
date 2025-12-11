// app.js - SolPredict (Devnet) - Japhet
(async () => {
  const web3 = solanaWeb3;
  const MEMO_PROGRAM_ID = new web3.PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
  const connection = new web3.Connection(web3.clusterApiUrl("devnet"), "confirmed");

  // UI
  const connectBtn = document.getElementById("connectBtn");
  const walletLabel = document.getElementById("walletLabel");
  const moonBtn = document.getElementById("moonBtn");
  const downBtn = document.getElementById("downBtn");
  const txStatus = document.getElementById("txStatus");
  const loadBtn = document.getElementById("loadBtn");
  const predList = document.getElementById("predList");
  const balBtn = document.getElementById("balBtn");
  const balanceDisplay = document.getElementById("balanceDisplay");
  const solPriceEl = document.getElementById("solPrice");

  let provider = null;
  let publicKey = null;

  function getProvider(){
    if ("solana" in window) {
      const p = window.solana;
      if (p.isPhantom) return p;
    }
    return null;
  }

  // Connect wallet
  connectBtn.addEventListener("click", async () => {
    provider = getProvider();
    if (!provider) { alert("Install Phantom and switch to Devnet."); return; }
    try {
      const res = await provider.connect();
      publicKey = res.publicKey;
      walletLabel.innerText = `${publicKey.toString().slice(0,6)}...${publicKey.toString().slice(-4)}`;
      connectBtn.innerText = "Connected";
      txStatus.innerText = "Connected to Phantom (Devnet)";
    } catch (e) {
      console.error(e); txStatus.innerText = "Connection cancelled.";
    }
  });

  // Check balance
  balBtn.addEventListener("click", async () => {
    if (!provider || !publicKey) { alert("Connect Phantom first."); return; }
    try {
      const lam = await connection.getBalance(publicKey);
      const sol = lam / web3.LAMPORTS_PER_SOL;
      balanceDisplay.innerText = `${sol.toFixed(4)} SOL`;
    } catch (e) {
      console.error(e); balanceDisplay.innerText = "Error fetching balance";
    }
  });

  // Send memo prediction
  async function sendPrediction(kind){
    if (!provider) { alert("Connect Phantom first."); return; }
    txStatus.innerText = "Preparing transaction...";
    try {
      const memoText = JSON.stringify({ type:"prediction", side:kind, by: provider.publicKey.toString(), ts: Date.now() });
      const memoIx = new web3.TransactionInstruction({
        keys:[], programId: MEMO_PROGRAM_ID, data: Buffer.from(memoText, "utf8")
      });
      const tx = new web3.Transaction().add(memoIx);
      tx.feePayer = provider.publicKey;
      const { blockhash } = await connection.getRecentBlockhash();
      tx.recentBlockhash = blockhash;
      txStatus.innerText = "Waiting for Phantom signature...";
      const signed = await provider.signAndSendTransaction(tx);
      txStatus.innerText = `Pending tx ${signed.signature} — confirming...`;
      await connection.confirmTransaction(signed.signature, "confirmed");
      txStatus.innerText = `✅ Confirmed: ${signed.signature}`;
      await loadRecent();
    } catch (err) {
      console.error(err);
      txStatus.innerText = "❌ Transaction failed or cancelled.";
    }
  }
  moonBtn.addEventListener("click", ()=> sendPrediction("moon"));
  downBtn.addEventListener("click", ()=> sendPrediction("down"));

  // Load recent memos from Memo program
  async function loadRecent(){
    predList.innerHTML = "";
    txStatus.innerText = "Loading recent predictions...";
    try {
      const sigs = await connection.getSignaturesForAddress(MEMO_PROGRAM_ID, { limit: 40 });
      if (!sigs || sigs.length === 0) { txStatus.innerText = "No predictions found."; return; }
      const sigList = sigs.map(s => s.signature);
      const txs = await connection.getParsedTransactions(sigList, { commitment: "confirmed" });
      const parsed = [];
      for (const tx of txs) {
        if (!tx) continue;
        const sig = tx.transaction.signatures ? tx.transaction.signatures[0] : tx.transaction.signatures;
        const blockTime = tx.blockTime || 0;
        // instructions could be at transaction.message.instructions
        const instrs = (tx.transaction && tx.transaction.message && tx.transaction.message.instructions) || tx.transaction.instructions || [];
        let memoData = null;
        for (const ix of instrs) {
          const pid = ix.programId || (ix.program && ix.program);
          if (pid && pid.toString && pid.toString() === MEMO_PROGRAM_ID.toString()) {
            if (ix.data) memoData = ix.data;
            else if (ix.parsed && ix.parsed.info && ix.parsed.info.memo) memoData = ix.parsed.info.memo;
            else if (ix.parsed && ix.parsed.info) memoData = ix.parsed.info;
          }
        }
        if (!memoData) continue;
        let text = "";
        try {
          if (typeof memoData === "string") text = memoData;
          else if (memoData instanceof Uint8Array || memoData instanceof ArrayBuffer) text = new TextDecoder().decode(memoData);
          else text = String(memoData);
        } catch (e) { text = String(memoData); }
        let obj = null;
        try { obj = JSON.parse(text); } catch { obj = { raw: text }; }
        parsed.push({ sig, time:blockTime, memo: obj });
      }
      parsed.sort((a,b)=> (b.time||0) - (a.time||0));
      const show = parsed.slice(0, 20);
      predList.innerHTML = "";
      show.forEach(p=>{
        const li = document.createElement("li");
        const ts = p.time ? new Date(p.time*1000).toLocaleString() : "unknown";
        let html = `<div class="pred-row"><div class="pred-side">${p.memo && p.memo.type==="prediction" ? (p.memo.side==="moon" ? "🌙 Moon" : "⬇ Down") : "Memo"}</div>`;
        html += `<div class="pred-meta"><small>${ts}</small><br/><small>by ${p.memo && p.memo.by ? p.memo.by.slice(0,6)+"..."+p.memo.by.slice(-4) : "unknown"}</small></div>`;
        html += `<div class="pred-sig"><small>${p.sig}</small></div></div>`;
        li.innerHTML = html;
        predList.appendChild(li);
      });
      txStatus.innerText = "Latest loaded.";
    } catch (e) {
      console.error(e);
      txStatus.innerText = "Error loading predictions.";
    }
  }
  loadBtn.addEventListener("click", loadRecent);

  // Price fetch (Coingecko) - stable public endpoint
  async function fetchSolPrice(){
    if (!solPriceEl) return;
    try {
      const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const price = data && data.solana && data.solana.usd ? data.solana.usd : null;
      if (price === null) throw new Error("Price data missing");
      solPriceEl.textContent = `$${price.toFixed(2)}`;
    } catch (err) {
      console.error("fetchSolPrice error:", err);
      solPriceEl.textContent = "Error fetching price";
    }
  }
  fetchSolPrice();
  setInterval(fetchSolPrice, 15000);

  // If Phantom already connected
  window.addEventListener("load", async () => {
    provider = getProvider();
    if (provider && provider.isConnected) {
      try {
        const res = await provider.connect({ onlyIfTrusted: true });
        if (res && res.publicKey) {
          publicKey = res.publicKey;
          walletLabel.innerText = `${publicKey.toString().slice(0,6)}...${publicKey.toString().slice(-4)}`;
        }
      } catch {}
    }
  });

})();
