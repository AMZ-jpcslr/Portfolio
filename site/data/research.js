// University research shown on both sites (steampunk home and YOMA-OS).
// Every figure comes from the PCRC repository's docs/EXPERIMENT_RESULTS.md and docs/M5_DEPLOYMENT.md.
// The repository is private, so no GitHub link is shown.
export const research = {
  key: 'pcrc',
  title: '正常な動きだけを学ぶ異常検知AI',
  short: 'PCRC',
  lab: 'MxD研究室',
  category: '大学での研究 ・ AIによる異常検知',
  period: '2026年7月20日〜',
  team: '1人（PCRCを異常検知に使う部分）',
  role: '異常検知への応用の実装・実験・評価、実機での計測',
  advisors: '野間先生（MxD研究室）、香取先生（リザバーの考案者）',
  tags: ['Python', 'PyTorch', '時系列予測', 'M5Stack'],
  lead: '機械の振動や音について「次の瞬間の値」を予測し、予測と実際のずれを異常の度合いとして扱うAIを研究しています。',
  summary: '学習には正常なデータだけを使います。故障のデータは集めにくいため、「いつもと違う動き」を見つける考え方をとっています。リザバーコンピューティングと予測符号化を組み合わせた手法で、PCRC（Predictive Coding with Reservoir Computing）と呼んでいます。故障の原因を特定するのではなく、学習した正常な状態から外れた動きを見つけるものです。',
  results: [
    { fig: '1.000', unit: 'ROC-AUC', line: '軸受の振動データ（CWRU）で、ボール・内輪・外輪の3種類の故障をすべて見分けた', note: '0 hp・故障径0.021インチの条件、3回の試行（seed）' },
    { fig: '約43ms', unit: '警報まで', line: '正常から故障に切り替わってから、3種類の故障とも約43ミリ秒で警報を出せた', note: '10フレーム中8フレームが閾値を超えたら警報とする条件' },
    { fig: '0.81', unit: 'ROC-AUC', line: 'ファンの音（MIMII）で、公式のベースライン（約0.74）を上回った', note: 'fan・ID 00・6 dB、3回の試行の平均' },
  ],
  thinkingTitle: '良い数値でも、そのまま現場で使えるとは限らない',
  thinking: [
    'ある負荷（0 hp）の正常データだけで学習したモデルは、ROC-AUCが0.997と高いままでした。ところが、別の負荷（1〜3 hp）の正常データをすべて異常と判定しており、正常データの誤検知率は約86％でした。',
    '想定する正常な運転条件をすべて学習に含めると、誤検知率は約1％まで下がり、故障の見逃しは0％のままでした。AUCだけを見ていると、この大きな誤検知に気づけません。そこで、誤検知率や見逃し率も並べて確かめるようにしています。',
  ],
  limits: 'ファンの音では、AUCは公式のベースラインを上回ったものの、誤検知を抑える閾値（正常データの99％点）にすると異常の約9割を見逃しました。このままでは実際の運用に使えないため、正常データだけで決められる別の閾値の決め方を検討しています。',
  device: 'M5Stack AtomS3で加速度を計測し、PCへ送る仕組みをつくりました。学習したモデルはM5向けのC言語ヘッダーに書き出せるようにし、float32の逐次計算でもPyTorch版とほぼ同じ結果になることをテストで確かめています。M5の上で推論まで動かすことが次の目標です。',
  figures: [
    { src: '/assets/research/crossload.webp', width: 1200, height: 720, alt: '負荷ごとの正常データの誤検知率を比べた棒グラフ。0 hpだけで学習すると1〜3 hpで100％、0〜3 hpで学習するといずれも1.4％以下。', caption: '学習に使う正常データの条件を変えたときの誤検知率（CWRU、負荷0〜3 hp）' },
    { src: '/assets/research/early-detection.webp', width: 1400, height: 626, alt: '正常から故障に切り替わる前後の予測誤差の折れ線グラフ。切り替わった直後に誤差が閾値を大きく超え、42.67ミリ秒後に警報が出ている。', caption: '正常からボール故障に切り替わる前後の予測誤差。42.67ミリ秒後に警報' },
  ],
  sources: [
    ['CWRU Bearing Data Center', 'https://engineering.case.edu/bearingdatacenter'],
    ['MIMII Dataset（Hitachi）', 'https://github.com/MIMII-hitachi/mimii_baseline/'],
  ],
};

// 得意分野: shared by the steampunk About page and YOMA-OS.
export const strengths = [
  {
    title: 'AIで「いつもと違う」を見つける',
    tech: 'Python / PyTorch / 時系列予測と評価設計',
    text: '研究では、正常な振動や音だけを学ばせ、予測とのずれから異常を見つけるAIに取り組んでいます。AUCだけでなく誤検知率や見逃し率も並べ、良い数値が別の条件でも通用するかを確かめています。ロボットサッカーでは、選手の位置を点数で評価する仕組みをシミュレーションで試しました。',
    evidence: ['異常検知AIの研究（PCRC）', 'SSL Robot AI'],
  },
  {
    title: '現場で動かし続ける仕組み',
    tech: 'WebSocket / 通信の検査 / M5Stack・センサー計測',
    text: '地震や気象の情報をDiscordへ知らせるBotを運用し、通信の中身を検査するツールを小さな会社で使っています。失敗したときの再試行や、ログで後から確かめられることを大切にしています。研究では、M5Stackで加速度を計測してPCへ送る仕組みもつくりました。',
    evidence: ['Shindo Bot', 'Inspection Proxy', '研究での実機計測'],
  },
  {
    title: '使う人の場面から考える画面設計',
    tech: 'React / TypeScript / Next.js',
    text: '歩く時間も含めて次に乗れる電車が分かるアプリや、就活の締切と選考日程をまとめるカレンダーをつくりました。使う人が最初に何を知りたいかを聞き、いつ、どの画面で操作するかを考えて設計しています。',
    evidence: ['まにあう', 'しゅうかつ手帳'],
  },
];
