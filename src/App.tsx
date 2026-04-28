import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Video, Users, Swords, Clock, AlertCircle, Radiation, Trophy, PieChart, Info, PlaySquare, History, Zap, Flame, Coffee } from 'lucide-react';

type ViewState = 'splash' | 'setup' | 'waiting' | 'duel' | 'results' | 'history';
type Scenario = 'intense' | 'bloody' | 'cozy';
type DuelPhase = 'drawing' | 'revealing' | 'speaking';
type Speaker = 'none' | 'me' | 'opponent';
type GameMode = 'highlow' | 'oldmaid' | 'bigtwo';
type EndReason = 'nuke' | 'natural' | null;

export default function App() {
  const [view, setView] = useState<ViewState>('splash');
  const [scenario, setScenario] = useState<Scenario>('intense');
  const [gameMode, setGameMode] = useState<GameMode>('highlow');

  // Old Maid State
  const [omCards, setOmCards] = useState<('joker' | 'safe')[]>(['safe', 'safe', 'safe']);
  const [omFlippedIndex, setOmFlippedIndex] = useState<number | null>(null);
  
  // Duel State
  const [phase, setPhase] = useState<DuelPhase>('drawing');
  const [speaker, setSpeaker] = useState<Speaker>('none');
  const [timeLeft, setTimeLeft] = useState(0);
  const [myCard, setMyCard] = useState<number | null>(null);
  const [oppCard, setOppCard] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const maxRounds = 5; // Reduced from 20 for prototype brevity

  // Stats State
  const [myTotalTime, setMyTotalTime] = useState(0);
  const [oppTotalTime, setOppTotalTime] = useState(0);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const [winner, setWinner] = useState<Speaker>('none');

  // Nuclear Button State
  const [isHoldingNuke, setIsHoldingNuke] = useState(false);
  const [myNukeProgress, setMyNukeProgress] = useState(0);
  const [oppNukeProgress, setOppNukeProgress] = useState(0); // Simulated opponent nuke
  const [isExploding, setIsExploding] = useState(false);

  // Splash to Setup transition
  const startSetup = () => {
    setView('setup');
    resetStats();
  };
  
  const initOldMaid = () => {
    const cards: ('joker' | 'safe')[] = ['safe', 'safe', 'safe'];
    cards[Math.floor(Math.random() * 3)] = 'joker';
    setOmCards(cards);
    setOmFlippedIndex(null);
  };

  // Setup to Waiting transition
  const startMatch = () => {
    setView('waiting');
    setTimeout(() => {
      setView('duel');
      if (gameMode === 'oldmaid') initOldMaid();
      resetRound(1);
    }, 2500);
  };

  const resetStats = () => {
    setMyTotalTime(0);
    setOppTotalTime(0);
    setEndReason(null);
    setWinner('none');
  };

  // Card Draw Logic
  const drawCard = () => {
    if (phase !== 'drawing') return;
    const myDraw = Math.floor(Math.random() * 13) + 1; // 1 to 13
    const oppDraw = Math.floor(Math.random() * 13) + 1;
    
    setMyCard(myDraw);
    setOppCard(oppDraw);
    setPhase('revealing');

    setTimeout(() => {
      // Determine winner (resolve ties randomly for prototype)
      let currentSpeaker: Speaker = 'none';
      if (myDraw > oppDraw) {
        currentSpeaker = 'me';
      } else if (oppDraw > myDraw) {
        currentSpeaker = 'opponent';
      } else {
        currentSpeaker = Math.random() > 0.5 ? 'me' : 'opponent';
      }
      
      setSpeaker(currentSpeaker);
      setPhase('speaking');
      setTimeLeft(10); // 10 seconds for prototype to move faster
    }, 2000);
  };

  // Speaking Timer & Round Logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (phase === 'speaking' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
        if (speaker === 'me') setMyTotalTime(prev => prev + 1);
        if (speaker === 'opponent') setOppTotalTime(prev => prev + 1);
      }, 1000);
    } else if (phase === 'speaking' && timeLeft === 0) {
      if (round >= maxRounds) {
        // Natural End
        setEndReason('natural');
        setWinner(myTotalTime > oppTotalTime ? 'me' : oppTotalTime > myTotalTime ? 'opponent' : 'none');
        setView('results');
      } else {
        resetRound(round + 1);
      }
    }
    return () => clearInterval(timer);
  }, [phase, timeLeft, round, speaker, myTotalTime, oppTotalTime]);

  const resetRound = (nextRound: number) => {
    setRound(nextRound);
    setPhase('drawing');
    setSpeaker('none');
    setMyCard(null);
    setOppCard(null);
    if (gameMode === 'oldmaid') initOldMaid();
  };

  // Old Maid Logic: Opponent auto-draw
  useEffect(() => {
    if (phase === 'drawing' && gameMode === 'oldmaid') {
      const isMyTurn = round % 2 === 1;
      if (!isMyTurn && omFlippedIndex === null) {
        const timer = setTimeout(() => {
          handleOMDraw(Math.floor(Math.random() * 3));
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [phase, gameMode, round, omFlippedIndex]);

  const handleOMDraw = (index: number) => {
    if (omFlippedIndex !== null || phase !== 'drawing') return;
    setOmFlippedIndex(index);
    
    const isJoker = omCards[index] === 'joker';
    const isMyTurn = round % 2 === 1;
    
    setPhase('revealing');

    setTimeout(() => {
      if (isMyTurn) {
        setSpeaker(isJoker ? 'opponent' : 'me');
      } else {
        setSpeaker(isJoker ? 'me' : 'opponent');
      }
      setPhase('speaking');
      setTimeLeft(10);
    }, 2000);
  };

  // Nuke Logic (Requires Both to press)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    // My Nuke Progress
    if (isHoldingNuke && !isExploding) {
      interval = setInterval(() => {
        setMyNukeProgress((prev) => Math.min(100, prev + 3.33));
      }, 100);
    } else if (!isHoldingNuke && myNukeProgress > 0 && !isExploding) {
      interval = setInterval(() => {
        setMyNukeProgress((prev) => Math.max(0, prev - 10)); // Decays
      }, 50);
    }

    return () => clearInterval(interval);
  }, [isHoldingNuke, myNukeProgress, isExploding]);

  // Simulated Opponent Nuke Strategy
  useEffect(() => {
    if (view !== 'duel' || isExploding) return;
    
    let oppInterval: NodeJS.Timeout;

    // Opponent gradually joins in if you hold long enough, creating dramatic tension
    if (myNukeProgress > 30) {
       oppInterval = setInterval(() => {
          setOppNukeProgress(prev => Math.min(100, prev + (Math.random() > 0.3 ? 5 : 0)));
       }, 150);
    } else {
       oppInterval = setInterval(() => {
          setOppNukeProgress(prev => Math.max(0, prev - 5));
       }, 50);
    }

    return () => clearInterval(oppInterval);
  }, [myNukeProgress, view, isExploding]);

  // Check Nuke Trigger Condition (Both hit 100)
  useEffect(() => {
    if (myNukeProgress >= 100 && oppNukeProgress >= 100 && !isExploding) {
      triggerExplosion();
    }
  }, [myNukeProgress, oppNukeProgress, isExploding]);


  const triggerExplosion = () => {
    setIsExploding(true);
    setIsHoldingNuke(false);
    
    setTimeout(() => {
      setEndReason('nuke');
      setWinner('none'); // Nuke is a tie
      setView('results');
      setIsExploding(false);
      setMyNukeProgress(0);
      setOppNukeProgress(0);
    }, 3000);
  };

  // Calculate percentages for results
  const totalTime = Math.max(1, myTotalTime + oppTotalTime);
  const myPercent = Math.round((myTotalTime / totalTime) * 100);
  const oppPercent = Math.round((oppTotalTime / totalTime) * 100);

  return (
    <motion.div 
      animate={
        (myNukeProgress > 0 || oppNukeProgress > 0) && !isExploding 
          ? { x: [0, -3, 3, -3, 3, 0], y: [0, 3, -3, 3, -3, 0] } 
          : { x: 0, y: 0 }
      }
      transition={{ repeat: Infinity, duration: 0.1 }}
      className="max-h-[100dvh] h-[100dvh] bg-zinc-950 text-zinc-50 font-sans overflow-hidden flex flex-col relative sm:items-center sm:justify-center"
    >
      <AnimatePresence mode="wait">
        {/* VIEW: SPLASH */}
        {view === 'splash' && !isExploding && (
          <motion.div 
            key="splash"
            className="flex-1 w-full max-w-md mx-auto flex items-center justify-center p-6 flex-col relative h-[100dvh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8 }}
          >
            <div className="absolute inset-0 bg-red-900/10 blur-3xl pointer-events-none rounded-full w-full h-full transform scale-150" />
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="z-10 text-center space-y-8 max-w-sm"
            >
              <div className="space-y-4">
                <p className="text-zinc-500 font-medium tracking-widest text-sm uppercase">當語言失去作用時</p>
                <h1 className="text-6xl font-display font-bold tracking-tighter text-white">決鬥<span className="text-red-500">.</span></h1>
              </div>
              <p className="text-zinc-400 text-lg leading-relaxed">
                情緒讓人說不清楚，也讓人聽不進去。不如，我們換個規則。
              </p>
              
              <button 
                onClick={startSetup}
                className="w-full py-4 mt-8 bg-zinc-100 text-zinc-900 font-bold text-lg rounded-xl hover:bg-white hover:scale-105 active:scale-95 transition-all outline-none focus:ring-4 focus:ring-red-500/50 shadow-[0_0_40px_rgba(255,255,255,0.1)]"
              >
                我們來決鬥
              </button>
              
              <button
                onClick={() => setView('history')}
                className="w-full py-4 bg-transparent border-2 border-zinc-800 text-zinc-400 font-bold text-base rounded-xl hover:text-white hover:border-zinc-600 active:scale-95 transition-all outline-none flex items-center justify-center gap-2"
              >
                <History className="w-5 h-5" /> 歷史對戰紀錄
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* VIEW: SETUP */}
        {view === 'setup' && !isExploding && (
          <motion.div
            key="setup"
            className="flex-1 flex flex-col max-w-md mx-auto w-full p-6 pt-12 overflow-y-auto h-[100dvh]"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h2 className="text-3xl font-display font-bold mb-6">設定規則</h2>
            
            <div className="space-y-8 flex-1">
              
              <section className="space-y-4">
                <span className="text-zinc-500 font-bold uppercase tracking-wider text-sm flex items-center gap-2">
                  <span className="w-6 h-[1px] bg-zinc-700"></span>
                  設定房間氛圍
                </span>
                
                <button onClick={() => setScenario('intense')} className={`w-full text-left p-4 rounded-xl border-2 transition-all ${scenario === 'intense' ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'}`}>
                  <div className="flex items-center gap-4 mb-2">
                    <Zap className={scenario === 'intense' ? 'text-blue-500' : 'text-zinc-500'} />
                    <h3 className="text-lg font-bold">激昂對峙</h3>
                  </div>
                  <p className="text-zinc-400 text-xs ml-10">保留一言不合就開戰的張力，節奏緊湊。</p>
                </button>

                <button onClick={() => setScenario('bloody')} className={`w-full text-left p-4 rounded-xl border-2 transition-all ${scenario === 'bloody' ? 'border-red-500 bg-red-500/10' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'}`}>
                  <div className="flex items-center gap-4 mb-2">
                    <Flame className={scenario === 'bloody' ? 'text-red-500' : 'text-zinc-500'} />
                    <h3 className="text-lg font-bold">血流成河</h3>
                  </div>
                  <p className="text-zinc-400 text-xs ml-10">殺紅了眼的深紅色調，適合絕對不妥協的戰局。</p>
                </button>

                <button onClick={() => setScenario('cozy')} className={`w-full text-left p-4 rounded-xl border-2 transition-all ${scenario === 'cozy' ? 'border-orange-500 bg-orange-500/10' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'}`}>
                  <div className="flex items-center gap-4 mb-2">
                    <Coffee className={scenario === 'cozy' ? 'text-orange-500' : 'text-zinc-500'} />
                    <h3 className="text-lg font-bold">營火談心</h3>
                  </div>
                  <p className="text-zinc-400 text-xs ml-10">溫暖微光的氛圍，或許能說出平常難以開口的話。</p>
                </button>
              </section>

              <section className="space-y-4">
                 <span className="text-zinc-500 font-bold uppercase tracking-wider text-sm flex items-center gap-2">
                  <span className="w-6 h-[1px] bg-zinc-700"></span>
                  選擇遊戲模式
                </span>
                
                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => setGameMode('highlow')}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${gameMode === 'highlow' ? 'border-zinc-500 bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold flex items-center gap-2"><PlaySquare size={16}/> 比大小</div>
                      <span className="text-[10px] bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded-sm uppercase">{maxRounds} 回合</span>
                    </div>
                    <p className="text-zinc-500 text-xs mt-2">每輪翻牌較大者取得發言權，最簡單粗暴。</p>
                  </button>

                  <button 
                    onClick={() => setGameMode('oldmaid')}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${gameMode === 'oldmaid' ? 'border-zinc-500 bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold flex items-center gap-2"><Users size={16}/> 抽鬼牌</div>
                      <span className="text-[10px] bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded-sm uppercase">{maxRounds} 回合</span>
                    </div>
                    <p className="text-zinc-400 text-xs mt-2">輪流抽對方的牌，抽到鬼牌則對方取得發言權。</p>
                  </button>

                  <button 
                    onClick={() => setGameMode('bigtwo')}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${gameMode === 'bigtwo' ? 'border-white bg-zinc-800' : 'border-zinc-800 bg-zinc-900'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold flex items-center gap-2 text-zinc-500"><Swords size={16}/> 大老二</div>
                      <span className="text-[10px] bg-zinc-800 text-zinc-600 px-2 py-0.5 rounded-sm uppercase">敬請期待</span>
                    </div>
                    <p className="text-zinc-600 text-xs mt-2">出掉牌型取得時間（對子 1 分 / 葫蘆 3 分）。</p>
                  </button>
                </div>
              </section>

            </div>

            <button 
              onClick={startMatch}
              className="mt-6 w-full py-4 bg-red-600 text-white font-bold text-lg rounded-xl hover:bg-red-500 hover:scale-105 active:scale-95 transition-all mb-8 flex items-center justify-center gap-2 shrink-0"
            >
              <Swords className="w-5 h-5" /> 發送決鬥邀請
            </button>
          </motion.div>
        )}

        {/* VIEW: WAITING */}
        {view === 'waiting' && !isExploding && (
          <motion.div
            key="waiting"
            className="flex-1 flex flex-col items-center justify-center h-[100dvh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="w-16 h-16 border-4 border-red-500/20 border-t-red-500 rounded-full animate-spin mb-6" />
            <h2 className="text-2xl font-display font-medium text-zinc-300 animate-pulse">等待對方加入...</h2>
            <p className="text-zinc-600 mt-2">冷靜一下，遊戲馬上開始</p>
          </motion.div>
        )}

        {/* VIEW: DUEL (Main App) */}
        {view === 'duel' && !isExploding && (
          <motion.div
            key="duel"
            className="flex flex-col h-[100dvh] absolute inset-0 w-full max-w-md mx-auto relative overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className={`absolute inset-0 blur-[100px] pointer-events-none transition-colors duration-[3s] ${
              scenario === 'bloody' ? 'bg-red-900/20' : 
              scenario === 'intense' ? 'bg-blue-900/20' : 
              scenario === 'cozy' ? 'bg-orange-600/10' : ''
            }`} />

            {/* ROUND INDICATOR */}
            <div className="absolute left-4 top-1/2 -translate-y-1/2 z-50 pointer-events-none flex flex-col gap-1 items-center bg-black/60 px-2 py-3 rounded-full border border-zinc-800/50 backdrop-blur-sm">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest writing-vertical">Round</span>
                <span className="text-lg font-display font-bold text-white leading-none">{round}</span>
                <span className="text-xs text-zinc-500 leading-none">/</span>
                <span className="text-xs text-zinc-500 leading-none">{maxRounds}</span>
            </div>

             {/* OPPONENT AREA (Top Half) */}
            <div className={`relative flex-1 bg-zinc-900 flex flex-col items-center justify-center overflow-hidden transition-all duration-700
              ${speaker === 'opponent' ? 'z-20 bg-zinc-800 border-b-4 border-emerald-500 shadow-[0_4px_50px_rgba(16,185,129,0.2)]' : ''}
              ${speaker === 'me' ? 'opacity-40 grayscale saturate-0' : ''}
            `}>
              <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <Video size={80} />
              </div>
              
              {/* Opponent Nuke Status (Shared Trigger) */}
              <div className="absolute top-4 right-4 z-40 opacity-70 flex flex-col items-end gap-1">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${oppNukeProgress > 0 ? 'bg-orange-950/80 border-orange-500/50' : 'bg-black/40 border-zinc-800'}`}>
                   <Radiation className={`w-3.5 h-3.5 ${oppNukeProgress > 0 ? 'text-orange-500 animate-pulse' : 'text-zinc-500'}`} />
                   <span className={`text-[10px] font-bold uppercase tracking-wider ${oppNukeProgress > 0 ? 'text-orange-400' : 'text-zinc-500'}`}>
                     對方核准
                   </span>
                </div>
                {/* Progress Bar for Opponent Nuke */}
                <div className="w-full h-1 bg-zinc-900 rounded-full overflow-hidden opacity-80">
                  <div 
                    className="h-full bg-orange-500 transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(249,115,22,0.8)]"
                    style={{ width: `${oppNukeProgress}%` }}
                  />
                </div>
              </div>

              <div className="z-10 flex flex-col items-center gap-2 mt-4 pointer-events-none">
                 <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center overflow-hidden">
                    <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Opponent&backgroundColor=3f3f46" alt="Opponent" className="w-full h-full object-cover" />
                 </div>
                 <span className="font-medium px-3 py-0.5 bg-black/50 rounded-full text-xs text-zinc-300">對方</span>
                 
                 {speaker === 'opponent' && (
                   <motion.div 
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center gap-1 mt-2"
                   >
                     <div className="bg-emerald-500/20 text-emerald-400 px-3 py-1 sm:px-4 sm:py-2 rounded-full font-bold flex items-center gap-2 text-sm">
                       <Mic size={16} /> 發言中
                     </div>
                     <div className="text-3xl sm:text-4xl font-display font-bold text-white mt-1">00:{timeLeft.toString().padStart(2, '0')}</div>
                   </motion.div>
                 )}

                 {speaker === 'me' && (
                   <div className="mt-2 bg-red-500/20 text-red-500 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
                     <MicOff size={14} /> 強制靜音
                   </div>
                 )}
              </div>
            </div>

            {/* THE TABLE (GAME AREA) - MIDDLE BAR */}
            <div className="h-24 sm:h-32 bg-zinc-950 flex shadow-2xl relative z-30 flex-none border-y border-zinc-800/50">
              {/* Nuke Warning Overlay if active */}
              {(myNukeProgress > 0 || oppNukeProgress > 0) && (
                <div className="absolute inset-0 bg-orange-950/80 z-40 flex items-center justify-center overflow-hidden">
                   <motion.div 
                    className="text-orange-500 font-display font-bold text-base sm:text-lg uppercase tracking-[0.2em] whitespace-nowrap opacity-50 mix-blend-screen"
                    animate={{ x: ['10%', '-10%'] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                   >
                     {myNukeProgress > 0 && oppNukeProgress === 0 ? '等待對方同時按下...' : 
                      oppNukeProgress > 0 && myNukeProgress === 0 ? '對方發起核爆終止，請長按確認...' : 
                      '!! 雙方確認核爆預備 !!'
                     }
                   </motion.div>
                   
                   {/* Table-wide tension bar */}
                   <div className="absolute bottom-0 left-0 h-1 bg-orange-600/50 w-full">
                     <div 
                       className="h-full bg-orange-500 transition-all duration-100 ease-linear shadow-[0_0_15px_rgba(249,115,22,1)]"
                       style={{ width: `${Math.max(myNukeProgress, oppNukeProgress)}%` }}
                     />
                   </div>
                </div>
              )}

              <div className="w-full h-full max-w-md mx-auto flex items-center justify-center px-4 relative">
                <AnimatePresence mode="popLayout">
                  {gameMode === 'highlow' && phase === 'drawing' && (
                    <motion.button
                      key="draw-btn"
                      onClick={drawCard}
                      className="group bg-zinc-800 hover:bg-zinc-700 px-6 py-3 sm:px-8 sm:py-4 rounded-xl border-2 border-zinc-700 hover:border-zinc-500 transition-all flex flex-col items-center gap-1 relative z-50 shadow-lg"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <span className="font-display font-bold tracking-widest uppercase text-sm sm:text-base">抽牌決定發言權</span>
                      <span className="text-zinc-400 text-xs sm:text-sm">為避免冷場，此為隨機結果</span>
                    </motion.button>
                  )}

                  {gameMode === 'highlow' && phase !== 'drawing' && (
                    <motion.div 
                      key="cards"
                      className="flex space-x-6 sm:space-x-12 w-full justify-center items-center relative z-50"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {/* Opponent Card Result */}
                      <div className="flex flex-col items-center gap-1 pointer-events-none">
                         <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-wider">對方</span>
                         <motion.div 
                          className={`w-12 h-16 sm:w-16 sm:h-24 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-900 border-2 sm:border-4 ${speaker === 'opponent' ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'border-zinc-300'}`}
                          initial={{ rotateY: 180 }}
                          animate={{ rotateY: 0 }}
                          transition={{ duration: 0.6 }}
                         >
                           {phase === 'speaking' || phase === 'revealing' ? (
                             <span className="text-xl sm:text-2xl font-bold font-display">{oppCard}</span>
                           ) : (
                             <div className="w-full h-full bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,#e4e4e7_5px,#e4e4e7_10px)] opacity-50" />
                           )}
                         </motion.div>
                      </div>

                      {/* VS Sign */}
                      <div className="text-zinc-600 font-display font-bold italic text-base sm:text-xl relative top-2">VS</div>

                      {/* My Card Result */}
                      <div className="flex flex-col items-center gap-1 pointer-events-none">
                         <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-wider">我</span>
                         <motion.div 
                          className={`w-12 h-16 sm:w-16 sm:h-24 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-900 border-2 sm:border-4 ${speaker === 'me' ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'border-zinc-300'}`}
                          initial={{ rotateY: 180 }}
                          animate={{ rotateY: 0 }}
                          transition={{ duration: 0.6, delay: 0.1 }}
                         >
                           {phase === 'speaking' || phase === 'revealing' ? (
                             <span className="text-xl sm:text-2xl font-bold font-display text-red-600">{myCard}</span>
                           ) : (
                             <div className="w-full h-full bg-[repeating-linear-gradient(-45deg,transparent,transparent_5px,#e4e4e7_5px,#e4e4e7_10px)] opacity-50" />
                           )}
                         </motion.div>
                      </div>
                    </motion.div>
                  )}

                  {gameMode === 'oldmaid' && (
                    <motion.div
                      key="oldmaid-cards"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-2 z-50 w-full"
                    >
                       <span className="text-zinc-400 text-xs font-bold uppercase tracking-widest text-center mb-2">
                         {phase === 'speaking' || phase === 'revealing'
                           ? (speaker === 'me' ? '換你發言' : '對方發言中')
                           : (round % 2 === 1 ? '換你抽對方的牌' : '對方正在抽你的牌...')
                         }
                       </span>
                       
                       <div className="flex gap-4 sm:gap-6 justify-center w-full">
                         {omCards.map((card, idx) => (
                           <motion.button
                             key={idx}
                             disabled={phase !== 'drawing' || round % 2 === 0 || omFlippedIndex !== null}
                             onClick={() => handleOMDraw(idx)}
                             className={`w-14 h-20 sm:w-16 sm:h-24 rounded-lg border-2 flex items-center justify-center transition-all bg-zinc-100
                               ${omFlippedIndex === idx 
                                  ? 'border-zinc-300 shadow-[0_0_20px_rgba(255,255,255,0.4)]' 
                                  : (round % 2 === 1 ? 'border-zinc-500 hover:border-emerald-500 cursor-pointer shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'border-zinc-700 opacity-60 cursor-not-allowed')
                               }
                               ${omFlippedIndex !== null && omFlippedIndex !== idx ? 'opacity-30 scale-95' : ''}
                             `}
                             initial={{ rotateY: 180 }}
                             animate={{ rotateY: omFlippedIndex === idx ? 0 : 180 }}
                             transition={{ duration: 0.6 }}
                           >
                             {omFlippedIndex === idx ? (
                               card === 'joker' ? <span className="text-3xl sm:text-4xl">🃏</span> : <span className="text-3xl sm:text-4xl">✅</span>
                             ) : (
                               <div className="w-full h-full bg-[repeating-linear-gradient(-45deg,transparent,transparent_5px,#d4d4d8_5px,#d4d4d8_10px)] rounded opacity-50" />
                             )}
                           </motion.button>
                         ))}
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* MY AREA (Bottom Half) */}
            <div className={`relative flex-1 bg-zinc-900 flex flex-col items-center justify-center overflow-hidden transition-all duration-700
              ${speaker === 'me' ? 'z-20 bg-zinc-800 border-t-4 border-emerald-500 shadow-[0_-4px_50px_rgba(16,185,129,0.2)]' : ''}
              ${speaker === 'opponent' ? 'opacity-50 saturate-0 pointer-events-none' : ''}
            `}>
              <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <Video size={80} />
              </div>

              {/* NUCLEAR BUTTON CONTAINER ALWAYS ACCESSIBLE */}
              <div className="absolute bottom-6 right-4 z-50 outline-none select-none touch-none flex flex-col items-end">
                <button
                  onPointerDown={(e) => { e.preventDefault(); setIsHoldingNuke(true); }}
                  onPointerUp={() => setIsHoldingNuke(false)}
                  onPointerLeave={() => setIsHoldingNuke(false)}
                  onContextMenu={(e) => e.preventDefault()} // prevent context menu on mobile hold
                  className={`group relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 shadow-xl transition-all outline-none touch-none
                    ${isHoldingNuke ? 'bg-orange-600 border-orange-400 scale-110 shadow-[0_0_30px_rgba(234,88,12,0.8)]' : 'bg-black/60 border-zinc-700 hover:border-orange-500/50 backdrop-blur-md'}`}
                >
                  <Radiation className={`w-6 h-6 sm:w-8 sm:h-8 ${isHoldingNuke ? 'text-white' : 'text-zinc-500'}`} />
                  
                  {/* Circular Progress Ring */}
                  {myNukeProgress > 0 && (
                    <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none rounded-full" viewBox="0 0 100 100">
                      <circle
                        className="text-orange-950/50"
                        strokeWidth="8"
                        stroke="currentColor"
                        fill="transparent"
                        r="46"
                        cx="50"
                        cy="50"
                      />
                      <circle
                        className="text-orange-400"
                        strokeWidth="8"
                        strokeDasharray={289.026}
                        strokeDashoffset={289.026 - (289.026 * myNukeProgress) / 100}
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="transparent"
                        r="46"
                        cx="50"
                        cy="50"
                      />
                    </svg>
                  )}
                </button>
                <div className={`mt-2 font-display text-[10px] sm:text-xs text-right uppercase tracking-wider font-bold transition-all px-2 py-1 rounded bg-black/40 backdrop-blur-sm
                     ${isHoldingNuke ? 'text-orange-400' : 'text-zinc-500'}`}>
                  長按中止決鬥
                </div>
              </div>
              
              {/* Massive "MUTED" Overlay when opponent speaks -> Cognitive Shift */}
              {speaker === 'opponent' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/40 z-30 backdrop-blur-sm pointer-events-none">
                  <motion.div
                    initial={{ scale: 2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                    className="flex flex-col items-center"
                  >
                    <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-red-500 flex items-center justify-center mb-4 sm:mb-6 shadow-[0_0_30px_rgba(239,68,68,0.4)]">
                      <MicOff size={32} className="text-white sm:w-12 sm:h-12" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-widest shadow-black drop-shadow-md">強制靜音中</h2>
                    <p className="text-zinc-300 mt-2 font-medium bg-black/50 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-sm">請安靜聽對方說完</p>
                  </motion.div>
                </div>
              )}

              <div className="z-10 flex flex-col items-center gap-2 -mt-4 pointer-events-none">
                 {/* Only show my avatar prominently if I am speaking or waiting */}
                 {speaker !== 'opponent' && (
                   <>
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center overflow-hidden">
                       <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Me&backgroundColor=18181b" alt="Me" className="w-full h-full object-cover" />
                    </div>
                    <span className="font-medium px-3 py-0.5 bg-black/50 rounded-full text-xs text-zinc-300">我 (本機)</span>
                   </>
                 )}
                 
                 {speaker === 'me' && (
                   <motion.div 
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center gap-1 mt-2"
                   >
                     <div className="bg-emerald-500/20 text-emerald-400 px-4 py-2 sm:px-6 sm:py-3 rounded-full font-bold flex items-center gap-2 text-sm sm:text-lg animate-pulse shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                       <Mic size={20} /> 放膽說吧
                     </div>
                     <div className="flex items-center gap-3 text-4xl sm:text-5xl font-display font-bold text-white mt-2 sm:mt-4 tracking-tighter">
                       <Clock size={32} className="text-emerald-500 sm:w-10 sm:h-10" />
                       00:{timeLeft.toString().padStart(2, '0')}
                     </div>
                   </motion.div>
                 )}
              </div>
            </div>
          </motion.div>
        )}

        {/* NUCLEAR EXPLOSION VEIL */}
        {isExploding && (
          <motion.div
            key="explosion"
            className="absolute inset-0 z-[100] flex items-center justify-center bg-white"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ 
              opacity: [0, 1, 1, 0], 
              scale: [0.5, 1.5, 2, 1.5],
              backgroundColor: ['#fff', '#fff', '#f97316', '#000']
            }}
            transition={{ duration: 2.5, times: [0, 0.1, 0.5, 1], ease: 'easeOut' }}
          >
            <Radiation className="w-48 h-48 sm:w-64 sm:h-64 text-black opacity-20 animate-spin-fast" />
          </motion.div>
        )}

        {/* VIEW: RESULTS */}
        {view === 'results' && !isExploding && (
          <motion.div
            key="results"
            className="flex flex-col h-[100dvh] absolute inset-0 w-full max-w-md mx-auto bg-zinc-950 p-6 pt-16 overflow-y-auto"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', damping: 20 }}
          >
            <div className="flex-1 flex flex-col pt-8">
              {/* Header */}
              <div className="text-center mb-12">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring' }}
                  className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(0,0,0,0.5)] ${
                    endReason === 'nuke' ? 'bg-orange-500/20 text-orange-500 shadow-[0_0_40px_rgba(249,115,22,0.3)]' : 'bg-emerald-500/20 text-emerald-500'
                  }`}
                >
                  {endReason === 'nuke' ? <Radiation size={40} /> : <Trophy size={40} />}
                </motion.div>
                
                <h2 className="text-sm font-bold text-zinc-500 uppercase tracking-[0.3em] mb-3">戰績紀錄</h2>
                <h1 className="text-4xl font-display font-bold text-white tracking-tight mb-2">
                  {endReason === 'nuke' ? '核爆終結' : '自然局數結束'}
                </h1>
                <p className="text-zinc-400">
                  {endReason === 'nuke' ? '你們達成了這場決鬥唯一的共識：停止。' : '規則就是規則，時間結束。'}
                </p>
              </div>

              {/* Stats Cards */}
              <div className="space-y-4">
                
                {/* Winner Card */}
                {endReason === 'natural' && (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                      <Trophy size={80} />
                    </div>
                    <div className="text-sm text-zinc-500 font-bold mb-1">勝敗判定</div>
                    <div className="text-2xl font-bold flex items-center gap-3">
                      {winner === 'me' && <><span className="text-emerald-500">你贏了</span> <span className="text-sm font-normal text-zinc-500 bg-zinc-950 px-2 py-1 rounded">話說得比較多</span></>}
                      {winner === 'opponent' && <><span className="text-red-500">對方贏了</span> <span className="text-sm font-normal text-zinc-500 bg-zinc-950 px-2 py-1 rounded">你聽得比較多</span></>}
                      {winner === 'none' && <span className="text-zinc-300">平手</span>}
                    </div>
                  </motion.div>
                )}

                {/* Speech Time Card */}
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6"
                >
                  <div className="flex items-center gap-2 mb-6">
                    <PieChart size={18} className="text-zinc-500" />
                    <span className="text-sm text-zinc-500 font-bold uppercase">發言時間佔比</span>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="h-4 w-full bg-zinc-800 rounded-full flex overflow-hidden mb-4">
                     <motion.div 
                       initial={{ width: 0 }}
                       animate={{ width: `${myPercent}%` }}
                       transition={{ duration: 1, delay: 0.8, ease: "easeOut" }}
                       className="h-full bg-emerald-500" 
                      />
                     <motion.div 
                       initial={{ width: 0 }}
                       animate={{ width: `${oppPercent}%` }}
                       transition={{ duration: 1, delay: 0.8, ease: "easeOut" }}
                       className="h-full bg-red-500" 
                      />
                  </div>

                  <div className="flex justify-between text-sm">
                    <div className="flex flex-col">
                      <span className="text-emerald-500 font-bold text-xl">{myPercent}%</span>
                      <span className="text-zinc-500 font-medium text-xs">你的發言</span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-red-500 font-bold text-xl">{oppPercent}%</span>
                      <span className="text-zinc-500 font-medium text-xs">對方的發言</span>
                    </div>
                  </div>

                </motion.div>

                {/* Insight */}
                 <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.7 }}
                  className="bg-zinc-900/50 border border-zinc-800/50 rounded-xl p-4 flex items-start gap-3 mt-4"
                >
                  <Info size={16} className="text-zinc-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    這些數字沒有對錯。長時間下來，常常提早爆炸的兩個人，跟每次都耐心打完局數的兩個人，是完全不同的相處模式。
                  </p>
                </motion.div>

              </div>
            </div>

            <div className="mt-12 space-y-3 pb-8 shrink-0">
               <button 
                onClick={() => { setView('setup'); resetStats(); }}
                className="w-full py-4 bg-white text-zinc-900 font-bold text-lg rounded-xl hover:bg-zinc-200 active:scale-95 transition-all outline-none"
               >
                 再決鬥一次
               </button>
               <button 
                onClick={() => { setView('splash'); resetStats(); }}
                className="w-full py-4 bg-transparent border-2 border-zinc-800 text-zinc-400 font-bold text-base rounded-xl hover:text-white hover:border-zinc-600 active:scale-95 transition-all outline-none"
               >
                 離開遊戲
               </button>
            </div>
          </motion.div>
        )}

        {/* VIEW: HISTORY */}
        {view === 'history' && !isExploding && (
          <motion.div
            key="history"
            className="flex flex-col h-[100dvh] absolute inset-0 w-full max-w-md mx-auto bg-zinc-950 p-6 pt-12 overflow-y-auto"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="flex items-center gap-4 mb-8">
               <button onClick={() => setView('splash')} className="text-zinc-500 hover:text-white transition-colors">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
               </button>
               <h2 className="text-2xl font-display font-bold">歷史對戰紀錄</h2>
            </div>

            <div className="space-y-4 flex-1">
              {[
                { id: 1, date: '2023-11-02', scenario: '血流成河', winner: 'me', desc: '你發言較多 (65% / 35%)', nuke: false },
                { id: 2, date: '2023-10-28', scenario: '營火談心', winner: 'none', desc: '核爆終止', nuke: true },
                { id: 3, date: '2023-10-15', scenario: '激昂對峙', winner: 'opponent', desc: '對方發言較多 (30% / 70%)', nuke: false },
              ].map((record) => (
                <div key={record.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                       <span className="text-xs text-zinc-500 font-bold">{record.date}</span>
                       <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-sm">{record.scenario}</span>
                    </div>
                    <div className={`font-bold ${record.nuke ? 'text-orange-500' : record.winner === 'me' ? 'text-emerald-500' : 'text-red-500'}`}>
                      {record.desc}
                    </div>
                  </div>
                  {record.nuke ? <Radiation className="text-orange-900/50" size={24} /> : <Trophy className="text-zinc-800" size={24} />}
                </div>
              ))}
              
              <div className="text-center pt-8 text-zinc-600 text-sm">
                目前僅顯示近期的測試紀錄
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </motion.div>
  );
}
