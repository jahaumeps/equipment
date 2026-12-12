import 'dotenv/config';

const projectId = process.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0284911955';
const dbId = process.env.VITE_FIREBASE_FIRESTORE_DB_ID || 'ai-studio-85c328d9-c61a-4b75-a48c-bbb46f43ea40';
const host = process.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
const port = process.env.VITE_FIRESTORE_EMULATOR_PORT || '8080';

const baseUrl = `http://${host}:${port}/v1/projects/${projectId}/databases/${dbId}/documents`;

const sampleEquipment = [
  {
    id: 'shure-mv7',
    fields: {
      name: { stringValue: 'Shure MV7 動圈式麥克風' },
      category: { stringValue: '錄音設備' },
      description: { stringValue: '支援 USB 與 XLR 雙介面，適合錄製教學影片與 Podcast。' },
      accessories: { stringValue: 'USB-C 線 x1、桌上型腳架 x1、防噴海綿 x1' },
      remarks: { stringValue: '歸還前請確認配件完整' },
      status: { stringValue: 'available' },
    },
  },
  {
    id: 'ipad-pro-11',
    fields: {
      name: { stringValue: 'iPad Pro 11 吋 (M4)' },
      category: { stringValue: '平板電腦' },
      description: { stringValue: '課堂簡報、Apple Pencil 筆記與行動錄影專用平板。' },
      accessories: { stringValue: '保護套 x1、USB-C 充電器 x1、Apple Pencil x1' },
      remarks: { stringValue: '借用期限 14 天' },
      status: { stringValue: 'available' },
    },
  },
  {
    id: 'mailada-x5qc',
    fields: {
      name: { stringValue: 'MAILADA 麥拉達 X5QC Mini 無線麥克風' },
      category: { stringValue: '錄音設備' },
      description: { stringValue: '一對四專業無線領夾麥克風，適合活動紀錄與訪談。' },
      accessories: { stringValue: '發射器 x4、接收器 x1、充電盒 x1' },
      remarks: { stringValue: '已充飽電' },
      status: { stringValue: 'loaned' },
    },
  },
];

async function seed() {
  for (const item of sampleEquipment) {
    const res = await fetch(`${baseUrl}/equipment/${item.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({ fields: item.fields }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`寫入 ${item.id} 失敗 (${res.status}): ${text}`);
    }
  }
  console.log(`已寫入 ${sampleEquipment.length} 筆測試設備到 Firestore Emulator (${dbId})`);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
