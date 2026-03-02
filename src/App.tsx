import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, Timer, Trophy, RefreshCw, ChevronRight, MapPin, Award } from 'lucide-react';
import { Country, GameStatus, Question, Rank } from './types';

const QUESTIONS_PER_GAME = 10;
const TIME_PER_QUESTION = 10;

export default function App() {
  const [status, setStatus] = useState<GameStatus>('START');
  const [countries, setCountries] = useState<Country[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch countries on mount
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await fetch('https://flagcdn.com/en/codes.json');
        const data = await response.json();
        const countryList = Object.entries(data).map(([code, name]) => ({
          code,
          name: name as string,
        })).filter(c => !c.code.startsWith('us-')); // Filter out US states for simplicity
        setCountries(countryList);
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to fetch countries:', error);
      }
    };
    fetchCountries();
  }, []);

  const generateQuestions = useCallback((allCountries: Country[]) => {
    const shuffled = [...allCountries].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, QUESTIONS_PER_GAME);
    
    return selected.map(correct => {
      const others = allCountries
        .filter(c => c.code !== correct.code)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
      
      const options = [correct, ...others].sort(() => 0.5 - Math.random());
      
      return {
        flagUrl: `https://flagcdn.com/w640/${correct.code}.png`,
        correctAnswer: correct,
        options,
      };
    });
  }, []);

  const startGame = () => {
    const newQuestions = generateQuestions(countries);
    setQuestions(newQuestions);
    setCurrentQuestionIndex(0);
    setScore(0);
    setStatus('PLAYING');
    startRound();
  };

  const startRound = () => {
    setTimeLeft(TIME_PER_QUESTION);
    setSelectedAnswer(null);
    setIsCorrect(null);
  };

  const handleAnswer = (answerCode: string) => {
    if (selectedAnswer || status !== 'PLAYING') return;

    if (timerRef.current) clearInterval(timerRef.current);
    
    setSelectedAnswer(answerCode);
    const correct = questions[currentQuestionIndex].correctAnswer.code === answerCode;
    setIsCorrect(correct);
    if (correct) setScore(s => s + 1);

    setTimeout(() => {
      nextQuestion();
    }, 1500);
  };

  const nextQuestion = () => {
    if (currentQuestionIndex + 1 < QUESTIONS_PER_GAME) {
      setCurrentQuestionIndex(i => i + 1);
      startRound();
    } else {
      setStatus('FINISHED');
    }
  };

  useEffect(() => {
    if (status === 'PLAYING' && !selectedAnswer) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            handleAnswer('TIMEOUT');
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, currentQuestionIndex, selectedAnswer]);

  const getRank = (score: number): Rank => {
    const percentage = (score / QUESTIONS_PER_GAME) * 100;
    if (percentage >= 80) return 'Global Ambassador';
    if (percentage >= 40) return 'Explorer';
    return 'Tourist';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
          <p className="text-zinc-400 font-mono text-sm tracking-widest uppercase">Initializing World Data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <AnimatePresence mode="wait">
        {status === 'START' && (
          <motion.div
            key="start"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-md w-full text-center space-y-8"
          >
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-emerald-500/20 blur-2xl rounded-full" />
              <Globe className="w-24 h-24 mx-auto text-emerald-500 relative" />
            </div>
            <div className="space-y-2">
              <h1 className="text-5xl font-bold tracking-tighter uppercase italic">World Flag Quiz</h1>
              <p className="text-zinc-400 text-sm font-mono uppercase tracking-wider">Test your global knowledge at high speed</p>
            </div>
            <button
              onClick={startGame}
              className="group relative w-full py-4 bg-zinc-100 text-zinc-950 font-bold rounded-2xl overflow-hidden transition-transform active:scale-95"
            >
              <div className="absolute inset-0 bg-emerald-500 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <span className="relative group-hover:text-white transition-colors flex items-center justify-center gap-2">
                START QUIZ <ChevronRight className="w-5 h-5" />
              </span>
            </button>
          </motion.div>
        )}

        {status === 'PLAYING' && (
          <motion.div
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-2xl w-full space-y-8"
          >
            {/* Progress Bar */}
            <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500"
                initial={{ width: 0 }}
                animate={{ width: `${((currentQuestionIndex + 1) / QUESTIONS_PER_GAME) * 100}%` }}
              />
            </div>

            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Question</p>
                <p className="text-2xl font-bold">{currentQuestionIndex + 1} <span className="text-zinc-600">/ {QUESTIONS_PER_GAME}</span></p>
              </div>
              <div className="flex flex-col items-end space-y-1">
                <div className="flex items-center gap-2 text-rose-500">
                  <Timer className={`w-5 h-5 ${timeLeft <= 3 ? 'animate-pulse' : ''}`} />
                  <span className="text-2xl font-mono font-bold">{timeLeft}s</span>
                </div>
              </div>
            </div>

            <div className="relative aspect-video w-full bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 shadow-2xl">
              <img
                src={questions[currentQuestionIndex].flagUrl}
                alt="Flag"
                className="w-full h-full object-contain p-8"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {questions[currentQuestionIndex].options.map((option) => {
                const isCorrectOption = option.code === questions[currentQuestionIndex].correctAnswer.code;
                const isSelected = selectedAnswer === option.code;
                const showCorrect = selectedAnswer && isCorrectOption;
                const showWrong = isSelected && !isCorrect;

                return (
                  <button
                    key={option.code}
                    onClick={() => handleAnswer(option.code)}
                    disabled={!!selectedAnswer}
                    className={`
                      relative p-6 text-left rounded-2xl border-2 transition-all duration-200
                      ${!selectedAnswer ? 'border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900' : 'cursor-default'}
                      ${showCorrect ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : ''}
                      ${showWrong ? 'border-rose-500 bg-rose-500/10 text-rose-400' : ''}
                      ${selectedAnswer && !showCorrect && !showWrong ? 'border-zinc-900 opacity-40' : ''}
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-lg">{option.name}</span>
                      {showCorrect && <Award className="w-5 h-5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {status === 'FINISHED' && (
          <motion.div
            key="finished"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 space-y-8 shadow-2xl relative overflow-hidden"
          >
            {/* Background Pattern */}
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Globe className="w-48 h-48" />
            </div>

            <div className="text-center space-y-2 border-b border-zinc-800 pb-6">
              <h2 className="text-xs font-mono text-zinc-500 uppercase tracking-[0.3em]">Passport Summary</h2>
              <h3 className="text-3xl font-bold italic uppercase tracking-tighter">Quiz Completed</h3>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center bg-zinc-950 p-6 rounded-3xl border border-zinc-800">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-zinc-500 uppercase">Final Score</p>
                  <p className="text-4xl font-bold text-emerald-500">{score} <span className="text-zinc-700 text-xl">/ {QUESTIONS_PER_GAME}</span></p>
                </div>
                <Trophy className="w-12 h-12 text-yellow-500/50" />
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-zinc-400">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm font-mono uppercase tracking-wider">Rank Issued</span>
                </div>
                <div className="p-8 bg-zinc-100 text-zinc-950 rounded-3xl text-center space-y-1">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-60">Status</p>
                  <p className="text-3xl font-black uppercase italic tracking-tighter">{getRank(score)}</p>
                </div>
              </div>
            </div>

            <button
              onClick={startGame}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" /> NEW EXPEDITION
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
