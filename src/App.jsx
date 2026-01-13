import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  Activity, 
  BookOpen, 
  Utensils, 
  Moon, 
  Trophy, 
  RotateCcw, 
  QrCode, 
  Footprints,
  Stethoscope,
  Syringe,
  Pill,
  Dumbbell,
  ClipboardList,
  Info
} from 'lucide-react';

// --- 定数・データ定義 ---

const MAX_STAT = 100;
const EVOLUTION_AGE = 3; // 進化する年齢（デモ用に短く設定）
const TICK_RATE = 3000; // ゲームループの間隔(ms)

// 進化先の定義
const EVOLUTIONS = {
  EGG: { id: 'egg', name: 'タマゴ', icon: '🥚', desc: 'どんな医療従事者になるかな？', color: 'bg-gray-100' },
  BABY: { id: 'baby', name: 'みならい', icon: '👶', desc: '病院の新人精霊', color: 'bg-yellow-100' },
  DOCTOR: { id: 'doctor', name: 'ドクター・スピリット', icon: <Stethoscope size={48} />, desc: '高い知力で診断を下すリーダー的存在。', color: 'bg-blue-100' },
  NURSE: { id: 'nurse', name: 'ナース・エンジェル', icon: <Syringe size={48} />, desc: '優しさで患者さんを癒やすケアのプロ。', color: 'bg-pink-100' },
  PT: { id: 'pt', name: 'マッスル・セラピスト', icon: <Dumbbell size={48} />, desc: '体力自慢！リハビリを支える力持ち。', color: 'bg-orange-100' },
  PHARMACIST: { id: 'pharmacist', name: 'ケミカル・マスター', icon: <Pill size={48} />, desc: 'お薬の知識で治療をサポート。', color: 'bg-green-100' },
  CLERK: { id: 'clerk', name: 'メディカル・クラーク', icon: <ClipboardList size={48} />, desc: '病院の顔として皆を支える縁の下の力持ち。', color: 'bg-purple-100' },
};

// 初期状態
const INITIAL_STATE = {
  stage: 'EGG', // EGG, BABY, ADULT
  evolutionId: 'egg',
  name: 'ななし',
  age: 0,
  hunger: 50, // 0-100 (0で空腹)
  happiness: 50, // 0-100
  sleepy: 0, // 0-100 (100で眠い)
  isSleeping: false,
  stats: {
    intellect: 0, // 知力 -> 医師/薬剤師
    stamina: 0,   // 体力 -> PT
    empathy: 0    // 優しさ -> 看護師/事務
  },
  lastLogin: Date.now(),
  birthTime: Date.now(),
};

// --- コンポーネント ---

export default function App() {
  // ゲームの状態
  const [gameState, setGameState] = useState(INITIAL_STATE);
  const [collection, setCollection] = useState([]); // 過去の履歴
  const [view, setView] = useState('main'); // main, collection, guide
  const [message, setMessage] = useState('こんにちは！今日はどうする？');
  const [showQRModal, setShowQRModal] = useState(false);
  
  // 状態のロード
  useEffect(() => {
    const savedState = localStorage.getItem('hospitalGame_state');
    const savedCollection = localStorage.getItem('hospitalGame_collection');
    
    if (savedCollection) {
      setCollection(JSON.parse(savedCollection));
    }

    if (savedState) {
      const parsed = JSON.parse(savedState);
      
      // オフライン時間の計算とパラメータ減少処理（簡易版）
      const now = Date.now();
      const timeDiff = now - parsed.lastLogin;
      const hoursPassed = timeDiff / (1000 * 60 * 60);
      
      // 長時間放置のペナルティ（最大でも-30まで）
      const penalty = Math.min(Math.floor(hoursPassed * 5), 30);
      
      setGameState(prev => ({
        ...parsed,
        hunger: Math.max(0, parsed.hunger - penalty),
        happiness: Math.max(0, parsed.happiness - penalty),
        lastLogin: now
      }));
      setMessage('おかえりなさい！少しお腹が空いたかも？');
    }
  }, []);

  // 状態のセーブ（変更があるたびに）
  useEffect(() => {
    localStorage.setItem('hospitalGame_state', JSON.stringify(gameState));
    localStorage.setItem('hospitalGame_collection', JSON.stringify(collection));
  }, [gameState, collection]);

  // ゲームループ (時間経過)
  useEffect(() => {
    const timer = setInterval(() => {
      if (gameState.stage === 'EGG') return; // タマゴは腹減らない
      if (gameState.isSleeping) return; // 寝てると減らない

      setGameState(prev => {
        // パラメータ自然減少
        const newHunger = Math.max(0, prev.hunger - 1);
        const newHappiness = Math.max(0, prev.happiness - 1);
        
        // 空腹や不機嫌時のメッセージ
        if (newHunger < 20 && prev.hunger >= 20) setMessage('お腹がすいています...');
        
        return {
          ...prev,
          hunger: newHunger,
          happiness: newHappiness,
          lastLogin: Date.now()
        };
      });
    }, TICK_RATE);

    return () => clearInterval(timer);
  }, [gameState.stage, gameState.isSleeping]);


  // アクションハンドラー
  const handleAction = (type) => {
    if (gameState.stage === 'EGG') {
      if (type === 'tap') {
        setMessage('タマゴが温かい...');
        checkEvolution({ ...gameState, age: gameState.age + 1 }); // タマゴはタップで進む
      }
      return;
    }

    if (gameState.isSleeping && type !== 'wakeup') {
      setMessage('zZz... 夢を見ています（起こしてあげよう）');
      return;
    }

    let newState = { ...gameState };
    let msg = '';

    switch (type) {
      case 'feed':
        newState.hunger = Math.min(MAX_STAT, newState.hunger + 30);
        newState.isSleeping = false; // 食べると起きる
        msg = 'おいしい！元気が出ました（病院食はおいしいね）';
        break;
      case 'study':
        newState.stats.intellect += 5;
        newState.hunger -= 10;
        newState.happiness -= 5;
        msg = '医学書を読みました！知力がアップ！';
        break;
      case 'exercise': // 院内ウォーキング
        newState.stats.stamina += 5;
        newState.hunger -= 15;
        newState.happiness += 5;
        msg = '院内を散歩しました。体力がアップ！';
        break;
      case 'play': // おしゃべり/手伝い
        newState.stats.empathy += 5;
        newState.happiness += 10;
        newState.hunger -= 5;
        msg = '患者さんの話し相手になりました。優しさがアップ！';
        break;
      case 'sleep':
        newState.isSleeping = true;
        newState.happiness += 10;
        msg = 'おやすみなさい...（回復中）';
        break;
      case 'wakeup':
        newState.isSleeping = false;
        msg = 'おはよう！今日も頑張ろう。';
        break;
      case 'tap':
        newState.happiness = Math.min(MAX_STAT, newState.happiness + 5);
        msg = 'なでなで...嬉しそうです。';
        break;
      default:
        break;
    }

    newState.age += 0.1; // 行動するごとに少し歳をとる
    setGameState(newState);
    setMessage(msg);
    checkEvolution(newState);
  };

  // 進化ロジック
  const checkEvolution = (currentState) => {
    if (currentState.stage === 'EGG' && currentState.age >= 5) {
      // タマゴ -> 赤ちゃん
      setGameState(prev => ({
        ...prev,
        stage: 'BABY',
        evolutionId: 'baby',
        age: 0,
        message: '産まれた！病院の精霊の赤ちゃんです。'
      }));
      setMessage('産まれた！どんな子に育つかな？');
    } else if (currentState.stage === 'BABY' && currentState.age >= EVOLUTION_AGE) {
      // 赤ちゃん -> 職業
      let nextEvo = EVOLUTIONS.CLERK; // デフォルト
      const { intellect, stamina, empathy } = currentState.stats;

      if (intellect > stamina && intellect > empathy) nextEvo = EVOLUTIONS.DOCTOR;
      else if (empathy > intellect && empathy > stamina) nextEvo = EVOLUTIONS.NURSE;
      else if (stamina > intellect && stamina > empathy) nextEvo = EVOLUTIONS.PT;
      else if (intellect > 10 && empathy > 10) nextEvo = EVOLUTIONS.PHARMACIST;

      setGameState(prev => ({
        ...prev,
        stage: 'ADULT',
        evolutionId: nextEvo.id,
        message: `${nextEvo.name}に進化した！`
      }));
      
      // コレクションに追加
      addToCollection(nextEvo);
      setMessage(`すごい！${nextEvo.name}に進化したよ！`);
    }
  };

  const addToCollection = (evo) => {
    setCollection(prev => {
      if (prev.some(item => item.id === evo.id)) return prev;
      return [...prev, { ...evo, date: new Date().toLocaleDateString() }];
    });
  };

  // リセット（世代交代）
  const handleReset = () => {
    if (confirm('今のパートナーとお別れして、新しいタマゴを育てますか？（コレクションは残ります）')) {
      setGameState({
        ...INITIAL_STATE,
        lastLogin: Date.now()
      });
      setMessage('新しい命がやってきました。');
    }
  };

  // QRコードボーナス処理（デモ）
  const handleQRScan = () => {
    setGameState(prev => ({
      ...prev,
      hunger: MAX_STAT,
      happiness: MAX_STAT,
      stats: {
        intellect: prev.stats.intellect + 10,
        stamina: prev.stats.stamina + 10,
        empathy: prev.stats.empathy + 10
      }
    }));
    setMessage('【QRボーナス】院内スポットを発見！全ステータスUP！');
    setShowQRModal(false);
  };

  // --- 表示用ヘルパー ---

  const getCharacterIcon = () => {
    const evo = Object.values(EVOLUTIONS).find(e => e.id === gameState.evolutionId) || EVOLUTIONS.EGG;
    // アイコンがReact要素か文字列かで出し分け
    return typeof evo.icon === 'string' ? <span className="text-6xl animate-bounce">{evo.icon}</span> : <div className="text-blue-600 animate-bounce">{evo.icon}</div>;
  };
  
  const getCharacterName = () => {
    const evo = Object.values(EVOLUTIONS).find(e => e.id === gameState.evolutionId) || EVOLUTIONS.EGG;
    return evo.name;
  };

  const getBgColor = () => {
     const evo = Object.values(EVOLUTIONS).find(e => e.id === gameState.evolutionId) || EVOLUTIONS.EGG;
     return evo.color || 'bg-white';
  };

  // --- メインレンダリング ---

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans max-w-md mx-auto shadow-2xl overflow-hidden relative">
      
      {/* ヘッダー */}
      <header className="bg-teal-600 text-white p-4 shadow-md z-10">
        <div className="flex justify-between items-center">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Heart className="fill-red-400 text-red-400" /> ホスピタル・ガーディアン
          </h1>
          <button onClick={() => setView('guide')} className="text-xs bg-teal-700 px-2 py-1 rounded">
            <Info size={16} />
          </button>
        </div>
      </header>

      {/* コンテンツエリア切り替え */}
      <main className="flex-1 flex flex-col relative overflow-y-auto pb-20">
        
        {view === 'main' && (
          <>
            {/* ステータスバー */}
            {gameState.stage !== 'EGG' && (
              <div className="bg-white p-3 grid grid-cols-2 gap-2 text-sm border-b">
                <div className="flex items-center gap-2">
                  <Utensils size={16} className="text-orange-500" />
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className="bg-orange-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${gameState.hunger}%` }}></div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-pink-500" />
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className="bg-pink-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${gameState.happiness}%` }}></div>
                  </div>
                </div>
              </div>
            )}

            {/* キャラクター表示エリア */}
            <div 
              className={`flex-1 flex flex-col items-center justify-center p-6 transition-colors duration-1000 ${getBgColor()}`}
              onClick={() => handleAction('tap')}
            >
              {/* 会話吹き出し */}
              <div className="mb-6 bg-white px-4 py-2 rounded-2xl shadow-lg relative max-w-[80%] text-center animate-fade-in-up">
                <p className="text-gray-700 text-sm font-medium">{message}</p>
                <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-white rotate-45"></div>
              </div>

              {/* キャラクター */}
              <div className="cursor-pointer transform hover:scale-110 transition-transform">
                {getCharacterIcon()}
              </div>

              <h2 className="mt-4 text-xl font-bold text-gray-800">{getCharacterName()}</h2>
              {gameState.stage === 'ADULT' && (
                 <span className="text-xs text-gray-500 mt-1 bg-white px-2 py-1 rounded-full border">
                   タップでなでる
                 </span>
              )}
              
              {gameState.isSleeping && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-0">
                  <Moon className="text-yellow-300 w-16 h-16 animate-pulse" />
                </div>
              )}
            </div>

            {/* アクションボタン */}
            <div className="bg-white p-4 grid grid-cols-3 gap-3 shadow-inner">
               {gameState.isSleeping ? (
                 <button onClick={() => handleAction('wakeup')} className="col-span-3 bg-yellow-500 text-white py-4 rounded-xl font-bold shadow-md hover:bg-yellow-600 active:scale-95 transition-all flex items-center justify-center gap-2">
                   <Moon /> 起こす
                 </button>
               ) : (
                 <>
                  <button onClick={() => handleAction('feed')} className="flex flex-col items-center gap-1 p-3 bg-orange-50 rounded-xl border border-orange-200 hover:bg-orange-100 active:scale-95 transition-all">
                    <Utensils className="text-orange-500" />
                    <span className="text-xs font-bold text-gray-600">ごはん</span>
                  </button>
                  <button onClick={() => handleAction('play')} className="flex flex-col items-center gap-1 p-3 bg-pink-50 rounded-xl border border-pink-200 hover:bg-pink-100 active:scale-95 transition-all">
                    <Heart className="text-pink-500" />
                    <span className="text-xs font-bold text-gray-600">あそぶ</span>
                  </button>
                  <button onClick={() => handleAction('sleep')} className="flex flex-col items-center gap-1 p-3 bg-indigo-50 rounded-xl border border-indigo-200 hover:bg-indigo-100 active:scale-95 transition-all">
                    <Moon className="text-indigo-500" />
                    <span className="text-xs font-bold text-gray-600">ねる</span>
                  </button>
                  
                  {/* 育成ボタン（タマゴ時代は非表示） */}
                  {gameState.stage !== 'EGG' && (
                    <>
                      <button onClick={() => handleAction('study')} className="flex flex-col items-center gap-1 p-3 bg-blue-50 rounded-xl border border-blue-200 hover:bg-blue-100 active:scale-95 transition-all">
                        <BookOpen className="text-blue-500" />
                        <span className="text-xs font-bold text-gray-600">べんきょう</span>
                      </button>
                      <button onClick={() => handleAction('exercise')} className="flex flex-col items-center gap-1 p-3 bg-green-50 rounded-xl border border-green-200 hover:bg-green-100 active:scale-95 transition-all">
                        <Footprints className="text-green-500" />
                        <span className="text-xs font-bold text-gray-600">さんぽ</span>
                      </button>
                      <button onClick={() => setShowQRModal(true)} className="flex flex-col items-center gap-1 p-3 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 active:scale-95 transition-all">
                        <QrCode className="text-gray-500" />
                        <span className="text-xs font-bold text-gray-600">QR読込</span>
                      </button>
                    </>
                  )}
                 </>
               )}
            </div>
          </>
        )}

        {view === 'collection' && (
          <div className="p-4">
            <h2 className="text-xl font-bold text-gray-700 mb-4 flex items-center gap-2">
              <BookOpen className="text-teal-600" /> 職員名鑑
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {collection.length === 0 ? (
                <p className="text-gray-400 text-center py-10">まだ記録がありません。<br/>精霊を育てて進化させよう！</p>
              ) : (
                collection.map((item, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-xl shadow border flex items-center gap-4">
                    <div className={`p-3 rounded-full ${item.color}`}>
                       {typeof item.icon === 'string' ? <span className="text-2xl">{item.icon}</span> : <div className="text-teal-600">{item.icon}</div>}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">{item.name}</h3>
                      <p className="text-xs text-gray-500">{item.date} 登録</p>
                      <p className="text-xs text-gray-600 mt-1">{item.desc}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {view === 'guide' && (
          <div className="p-6 bg-white min-h-full">
            <h2 className="text-xl font-bold text-teal-700 mb-4">遊び方ガイド</h2>
            <div className="space-y-4 text-sm text-gray-700">
              <section>
                <h3 className="font-bold border-b border-teal-100 mb-2">1. お世話をしよう</h3>
                <p>ごはんをあげたり、遊んだりして精霊を育てましょう。ブラウザを閉じても精霊は生きています。</p>
              </section>
              <section>
                <h3 className="font-bold border-b border-teal-100 mb-2">2. 進化させよう</h3>
                <p>「べんきょう」すると医師タイプに、「さんぽ」で体力自慢のPTタイプに... あなたの行動で将来の職業が変わります！</p>
              </section>
              <section>
                <h3 className="font-bold border-b border-teal-100 mb-2">3. 病院探索</h3>
                <p>院内の特定の場所に貼ってあるQRコードを読み込むと、成長に良いアイテムがもらえるかも？（デモ機能）</p>
              </section>
              <button 
                onClick={() => handleReset()}
                className="w-full mt-8 border border-red-300 text-red-500 py-2 rounded hover:bg-red-50"
              >
                データをリセットして最初から
              </button>
            </div>
          </div>
        )}

      </main>

      {/* フッターナビゲーション */}
      <nav className="bg-white border-t border-gray-200 flex justify-around p-2 pb-safe absolute bottom-0 w-full z-10">
        <button 
          onClick={() => setView('main')} 
          className={`flex flex-col items-center p-2 ${view === 'main' ? 'text-teal-600' : 'text-gray-400'}`}
        >
          <Heart size={24} className={view === 'main' ? 'fill-teal-100' : ''} />
          <span className="text-[10px] font-bold">ホーム</span>
        </button>
        <button 
          onClick={() => setView('collection')} 
          className={`flex flex-col items-center p-2 ${view === 'collection' ? 'text-teal-600' : 'text-gray-400'}`}
        >
          <Trophy size={24} />
          <span className="text-[10px] font-bold">名鑑</span>
        </button>
      </nav>

      {/* QRコードモーダル (デモ) */}
      {showQRModal && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center">
            <h3 className="text-xl font-bold mb-4">QRコード読み込み</h3>
            <div className="bg-gray-200 h-48 w-full rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
               <div className="absolute inset-0 border-4 border-teal-400 opacity-50 animate-pulse"></div>
               <p className="text-gray-500 text-sm">カメラ起動中...</p>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              院内のポスターにあるQRコードを写してください。<br/>
              (デモ版のためボタンで成功をシミュレートします)
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowQRModal(false)} className="flex-1 py-2 border border-gray-300 rounded-lg">キャンセル</button>
              <button onClick={handleQRScan} className="flex-1 py-2 bg-teal-600 text-white rounded-lg font-bold">スキャン成功！</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .pb-safe { padding-bottom: env(safe-area-inset-bottom); }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(10px) translateX(-50%); }
          to { opacity: 1; transform: translateY(0) translateX(-50%); }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
