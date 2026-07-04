// src/app/page.tsx
"use client";

import { useState, useEffect } from 'react';

interface Activity {
  id: string;
  TC_PGM_NAME: string;
  TC_DISTRICT: string;
  TC_VENUE: string;
  date: string;
  fee: number | string;
  quotaRemaining: number | string;
  TC_DAY?: string;
  TC_ACT_TYPE_NAME?: string;
  TC_TARGET_GRP?: string;
  TC_COACH_NAME?: string;
  ENROL_METHOD?: string;
  ENROL_START_DATE?: string;
  ENROL_END_DATE?: string;
  BALLOT_END_DATE?: string;
  TC_URL?: string;
}

function normalizeActivity(item: Record<string, any>): Activity {
  const startDate = item.PGM_START_DATE ?? item.date ?? '';
  const endDate = item.PGM_END_DATE ?? '';
  const date = startDate ? (endDate && endDate !== startDate ? `${startDate} ~ ${endDate}` : startDate) : '';

  return {
    id: item.ACTIVITY_NO ?? item.id ?? '',
    TC_PGM_NAME: item.TC_PGM_NAME ?? item.EN_PGM_NAME ?? '',
    TC_DISTRICT: item.TC_DISTRICT ?? item.EN_DISTRICT ?? '',
    TC_VENUE: item.TC_VENUE ?? item.EN_VENUE ?? '',
    date,
    fee: item.FEE ?? item.fee ?? 0,
    quotaRemaining: item.PLACES_LEFT ?? item.QUOTA ?? item.quotaRemaining ?? 0,
    TC_DAY: item.TC_DAY ?? item.EN_DAY,
    TC_ACT_TYPE_NAME: item.TC_ACT_TYPE_NAME ?? item.EN_ACT_TYPE_NAME,
    TC_TARGET_GRP: item.TC_TARGET_GRP ?? item.EN_TARGET_GRP,
    TC_COACH_NAME: item.TC_COACH_NAME ?? item.EN_COACH_NAME ?? item.COACH_NAME,
    ENROL_METHOD: item.ENROL_METHOD,
    ENROL_START_DATE: item.ENROL_START_DATE,
    ENROL_END_DATE: item.ENROL_END_DATE,
    BALLOT_END_DATE: item.BALLOT_END_DATE ?? item.ballotEndDate,
    TC_URL: item.TC_URL ?? item.EN_URL ?? item.SC_URL,
  };
}

export default function SmartPlayApp() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // 搜尋與篩選狀態
  const [searchQuery, setSearchQuery] = useState<string>('All');
  const [titleQuery, setTitleQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [showIncomingDateWithQuota, setShowIncomingDateWithQuota] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  useEffect(() => {
    fetch('/api/activities')
      .then(res => res.json())
      .then(json => {
        if (json.status === 'success') {
          const normalized = Array.isArray(json.raw) ? json.raw.map(normalizeActivity) : [];
          setActivities(normalized);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // 1. 動態取得所有不重複的地區，用來產出下拉選單
  const districts = ['All', ...new Set(activities.map(a => a.TC_DISTRICT).filter(Boolean))];
  const activityTypeOptions = ['All', ...new Set(activities.map(a => a.TC_ACT_TYPE_NAME).filter(Boolean))];

  // 2. 核心邏輯：動態過濾前端畫面
  const filteredActivities = activities
    .filter(act => {
      const normalizedSearchQuery = searchQuery.toLowerCase().trim();
      const matchesSearch = searchQuery === 'All' || !searchQuery || act.TC_ACT_TYPE_NAME?.toLowerCase().trim() === normalizedSearchQuery;
      const matchesTitle = !titleQuery || act.TC_PGM_NAME?.toLowerCase().includes(titleQuery.toLowerCase());
      const matchesDistrict = selectedDistrict === 'All' || act.TC_DISTRICT === selectedDistrict;

      const currentDate = new Date();
      const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
      const ballotEndDateText = act.BALLOT_END_DATE || '';
      const ballotEndDateMatch = ballotEndDateText.match(/(\d{4})-(\d{2})-(\d{2})/);
      const ballotEndDate = ballotEndDateMatch ? new Date(Number(ballotEndDateMatch[1]), Number(ballotEndDateMatch[2]) - 1, Number(ballotEndDateMatch[3])) : null;
      const isIncomingDate = ballotEndDate ? ballotEndDate < currentDateOnly : false;

      const hasRemainingPlaces = Number(act.quotaRemaining) > 0;
      const matchesIncomingDateWithQuota = !showIncomingDateWithQuota || (isIncomingDate && hasRemainingPlaces);

      return matchesSearch && matchesTitle && matchesDistrict && matchesIncomingDateWithQuota;
    })
    .sort((a, b) => {
      const aDate = a.date ? new Date(a.date.split(' ~ ')[0]).getTime() : 0;
      const bDate = b.date ? new Date(b.date.split(' ~ ')[0]).getTime() : 0;
      return aDate - bDate;
    });

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">
            SmartPLAY 康體活動空缺即時查 🏊‍♂️
          </h1>
          <p className="text-slate-400 mt-2">即時篩選全港尚有餘額的社區康樂體育活動</p>
        </header>

        {/* 搜尋與篩選列 */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 items-stretch">
          <label className="flex-1 min-w-0 flex items-center gap-2 px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 min-h-[48px]">
            <span className="text-sm shrink-0">🎯</span>
            <input
              list="activity-types"
              type="text"
              placeholder="活動類型"
              className="w-full min-w-0 bg-transparent outline-none text-white placeholder-slate-500"
              value={searchQuery === 'All' ? '' : searchQuery}
              onChange={(e) => setSearchQuery(e.target.value || 'All')}
            />
            <datalist id="activity-types">
              {activityTypeOptions.map(type => (
                <option key={type} value={type} />
              ))}
            </datalist>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-2 px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 min-h-[48px]">
            <span className="text-sm shrink-0">🔎</span>
            <input
              type="text"
              placeholder="活動標題"
              className="w-full min-w-0 bg-transparent outline-none text-white placeholder-slate-500"
              value={titleQuery}
              onChange={(e) => setTitleQuery(e.target.value)}
            />
          </label>
          <label className="min-w-[180px] min-w-0 flex items-center gap-2 px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 min-h-[48px]">
            <span className="text-sm shrink-0">📍</span>
            <input
              list="districts"
              type="text"
              placeholder="地區"
              className="w-full min-w-0 bg-transparent outline-none text-white placeholder-slate-500"
              value={selectedDistrict === 'All' ? '' : selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value || 'All')}
            />
            <datalist id="districts">
              {districts.map(dist => (
                <option key={dist} value={dist} />
              ))}
            </datalist>
          </label>
          <label className="flex items-center gap-2 px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-300 cursor-pointer min-h-[48px]">
            <input
              type="checkbox"
              checked={showIncomingDateWithQuota}
              onChange={(e) => setShowIncomingDateWithQuota(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500"
            />
            即將開始且有餘額
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 min-h-[48px]">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${viewMode === 'cards' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
            >
              卡片
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${viewMode === 'table' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
            >
              表格
            </button>
          </div>
        </div>

        {/* 列表渲染 */}
        {loading ? (
          <div className="text-center py-12 text-slate-400 animate-pulse">正在從康文署抓取最新空缺數據...</div>
        ) : (
          <div>
            <div className="text-sm text-slate-400 mb-4">
              找到 {filteredActivities.length} 個符合條件的空缺活動
            </div>
            
            {viewMode === 'cards' ? (
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                {filteredActivities.map((act) => (
                  <div key={act.id} className="p-5 bg-slate-800/60 rounded-2xl border border-slate-700/50 hover:border-cyan-500/50 transition-all shadow-lg flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="px-2.5 py-0.5 bg-cyan-500/10 text-cyan-400 rounded-full text-xs font-semibold">
                          {act.TC_DISTRICT}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${Number(act.quotaRemaining) > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                          {Number(act.quotaRemaining) > 0 ? `餘額: ${act.quotaRemaining}` : '已額滿'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-100 line-clamp-2 mb-2">{act.TC_PGM_NAME}</h3>
                      <p className="text-sm text-slate-400 flex items-center gap-1">📍 {act.TC_VENUE}</p>
                      <p className="text-sm text-slate-400 flex items-center gap-1 mt-1">📅 {act.date}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between items-center gap-2">
                      <span className="text-sm font-bold text-emerald-400">
                        ${Number(act.fee).toLocaleString()} <span className="text-xs text-slate-500 font-normal">/ 報名費</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedActivity(act)}
                        className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs rounded-lg transition-colors"
                      >
                        詳情
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-800/60">
                <table className="min-w-full text-sm text-slate-300">
                  <thead className="bg-slate-800/80 text-slate-400">
                    <tr>
                      <th className="px-4 py-3 text-left">活動名稱</th>
                      <th className="px-4 py-3 text-left">地區</th>
                      <th className="px-4 py-3 text-left">日期</th>
                      <th className="px-4 py-3 text-left">餘額</th>
                      <th className="px-4 py-3 text-left">費用</th>
                      <th className="px-4 py-3 text-left">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredActivities.map((act) => (
                      <tr key={act.id} className="border-t border-slate-700/60">
                        <td className="px-4 py-3 font-medium text-white">{act.TC_PGM_NAME}</td>
                        <td className="px-4 py-3">{act.TC_DISTRICT}</td>
                        <td className="px-4 py-3">{act.date}</td>
                        <td className="px-4 py-3">{act.quotaRemaining}</td>
                        <td className="px-4 py-3">${Number(act.fee).toLocaleString()}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedActivity(act)}
                            className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 whitespace-nowrap"
                          >
                            詳情
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredActivities.length === 0 && (
              <div className="text-center py-12 text-slate-500">沒有符合搜尋條件的空缺活動。</div>
            )}
          </div>
        )}
      </div>

      {selectedActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400">
                  {selectedActivity.TC_DISTRICT}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white">{selectedActivity.TC_PGM_NAME}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                關閉
              </button>
            </div>

            <div className="mt-6 space-y-3 text-sm text-slate-300">
              <div className="flex items-start gap-2"><span className="text-slate-500">📍</span><span>{selectedActivity.TC_VENUE}</span></div>
              <div className="flex items-start gap-2"><span className="text-slate-500">📅</span><span>{selectedActivity.date}</span></div>
              {selectedActivity.TC_DAY && <div className="flex items-start gap-2"><span className="text-slate-500">🗓️</span><span>{selectedActivity.TC_DAY}</span></div>}
              {selectedActivity.TC_TARGET_GRP && <div className="flex items-start gap-2"><span className="text-slate-500">👥</span><span>{selectedActivity.TC_TARGET_GRP}</span></div>}
              {selectedActivity.TC_COACH_NAME && <div className="flex items-start gap-2"><span className="text-slate-500">🏋️</span><span>教練: {selectedActivity.TC_COACH_NAME}</span></div>}
              <div className="flex items-start gap-2"><span className="text-slate-500">💰</span><span>${Number(selectedActivity.fee).toLocaleString()} / 報名費</span></div>
              <div className="flex items-start gap-2"><span className="text-slate-500">🎫</span><span>餘額: {selectedActivity.quotaRemaining}</span></div>
              {selectedActivity.ENROL_METHOD && <div className="flex items-start gap-2"><span className="text-slate-500">📝</span><span>報名方法: {selectedActivity.ENROL_METHOD}</span></div>}
              {(selectedActivity.ENROL_START_DATE || selectedActivity.ENROL_END_DATE) && (
                <div className="flex items-start gap-2"><span className="text-slate-500">⏰</span><span>報名期: {selectedActivity.ENROL_START_DATE || '-'} ~ {selectedActivity.ENROL_END_DATE || '-'}</span></div>
              )}
            </div>

            {selectedActivity.TC_URL && (
              <div className="mt-6">
                <a
                  href={selectedActivity.TC_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
                >
                  開啟官方詳情
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}