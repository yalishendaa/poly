import 'dotenv/config';
import readline from 'node:readline';
import { resolveTargetsFromUrl } from './resolver.js';
import { startPaper } from './modes/paper.js';
import { setSelectedAssetIds } from './adapters/marketFeed.js';
function parseArgs(argv) {
    const args = argv.slice(2);
    let url;
    const opts = {};
    for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (!a)
            continue;
        if (a === '--select') {
            const next = args[i + 1];
            if (next && !next.startsWith('--')) {
                opts.select = next;
                i++;
            }
            continue;
        }
        if (!a.startsWith('--') && !url) {
            url = a;
        }
    }
    const result = { opts };
    if (url)
        result.url = url;
    return result;
}
function ask(question) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => rl.question(question, (ans) => { rl.close(); resolve(ans.trim()); }));
}
function printUsageAndExit() {
    console.log('Usage: npm run start:paper:url -- <polymarket URL> [--select "<indices|tokenIds>"]');
    console.log('Examples:');
    console.log('  npm run start:paper:url -- https://polymarket.com/event/chile-presidential-election');
    console.log('  npm run start:paper:url -- https://polymarket.com/market/will-btc-hit-200k --select "0,1"');
    process.exit(1);
}
function fmtRow(i, m) {
    const mid = (m.bestBid + m.bestAsk) / 2;
    return `${String(i).padStart(2, '0')}) ${m.outcomeName} | tokenId=${m.tokenId} | bid=${m.bestBid} ask=${m.bestAsk} mid=${mid.toFixed(3)}`;
}
function parseSelection(input, total, tokenIds) {
    const raw = input.split(',').map(s => s.trim()).filter(Boolean);
    const picked = [];
    for (const r of raw) {
        if (/^\d+$/.test(r)) {
            const idx = parseInt(r, 10);
            if (idx >= 0 && idx < total) {
                const token = tokenIds[idx];
                if (token)
                    picked.push(token);
            }
        }
        else if (/^\d+$/.test(r) || r.startsWith('0x')) {
            // допускаем большие числовые tokenId (децимал) или 0x-вид
            picked.push(r);
        }
    }
    return Array.from(new Set(picked));
}
async function main() {
    const { url, opts } = parseArgs(process.argv);
    if (!url)
        printUsageAndExit();
    // 1) резолвим все исходы по URL (ничего не запускаем)
    const outcomes = await resolveTargetsFromUrl(url);
    if (!outcomes.length) {
        console.log('No outcomes resolved from this URL (check slug).');
        process.exit(1);
    }
    console.log('Found outcomes (no filter):');
    outcomes.forEach((m, i) => console.log(fmtRow(i, m)));
    // 2) если --select не задан — спрашиваем выбор
    let chosenTokenIds = [];
    if (opts.select) {
        chosenTokenIds = parseSelection(opts.select, outcomes.length, outcomes.map(o => o.tokenId));
    }
    else {
        const ans = await ask('Pick outcomes by indices or paste tokenIds (comma-separated): ');
        chosenTokenIds = parseSelection(ans, outcomes.length, outcomes.map(o => o.tokenId));
    }
    // 3) валидация выбора
    const chosen = outcomes.filter(o => chosenTokenIds.includes(o.tokenId));
    if (!chosen.length) {
        console.log('Nothing selected. Exit.');
        process.exit(0);
    }
    // 4) ограничим фид только выбранными asset_ids
    setSelectedAssetIds(chosen.map(c => c.tokenId));
    // 5) запускаем paper для выбранных исходов
    console.log(`Starting paper mode for ${chosen.length} outcomes...`);
    await startPaper(chosen);
}
main().catch((e) => {
    console.error(e?.message || e);
    process.exit(1);
});
//# sourceMappingURL=cli.js.map