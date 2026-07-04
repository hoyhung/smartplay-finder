// src/app/api/activities/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const response = await fetch('https://data.smartplay.lcsd.gov.hk/rest/cms/api/v1/publ/contents/open-data/activity-prog/file', {
      headers: {
        // 有些政府 API 規定一定要有 User-Agent 否則會回傳 403 Forbidden
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      next: { revalidate: 60 } // 先改成快取 1 分鐘方便除錯
    });

    if (!response.ok) {
      return NextResponse.json({ status: 'error', message: `政府 Server 回應失敗，狀態碼: ${response.status}` }, { status: response.status });
    }

    const rawData = await response.json();
    
    // 🔥 關鍵除錯：在你的 Mac 終端機印出資料結構的前面一小部分
    console.log('====== 康文署 API 原始結構除錯 ======');
    console.log('型態:', typeof rawData, '是否為陣列:', Array.isArray(rawData));
    console.log('最外層的 Keys:', Object.keys(rawData));
    // 如果它是個物件，印出前三個欄位看看
    if (!Array.isArray(rawData)) {
      console.log('預覽部分內容:', JSON.stringify(rawData).substring(0, 500));
    } else {
      console.log('陣列長度:', rawData.length, '第一筆資料:', rawData[0]);
    }
    console.log('==================================');

    // 先不做任何過濾，原封不動把資料傳給前端
    return NextResponse.json({ status: 'success', raw: rawData });

  } catch (error: any) {
    console.error('後端抓取失敗原因:', error);
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}