/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Upload, Briefcase, ChevronRight, FileText, X, Loader2, ExternalLink, ChevronDown, ChevronUp, CheckCircle2, MessageSquare, Trophy, Frown, BarChart3, Award, RefreshCcw, BookOpen, Code, Lightbulb, ArrowLeft } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface Job {
  "Job Title": string;
  "Job Description": string;
  "Job Link": string;
  "Job Match": number;
}

interface InterviewQuestion {
  "Question": string;
  "Level": string;
}

interface InterviewAnswer {
  question: string;
  answer: string;
}

interface EvaluationResult {
  "Technical Knowlegde": string | number;
  "Critical Thinking": string | number;
  "Attention to Detail": string | number;
  "Systems Thinking": string | number;
  "Communication & Synthesis": string | number;
}

export default function App() {
  const [view, setView] = useState<'home' | 'upload' | 'results' | 'interview' | 'interview-results' | 'prepare'>('home');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Reading your resume...');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [expandedJob, setExpandedJob] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appliedJobs, setAppliedJobs] = useState<Set<number>>(new Set());
  const [selectedJobForInterview, setSelectedJobForInterview] = useState<Job | null>(null);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewLoadingMessage, setInterviewLoadingMessage] = useState('Finding Company Information.......');
  
  // Interview Session State
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(180);
  const [userAnswer, setUserAnswer] = useState('');
  const [isInterviewSessionActive, setIsInterviewSessionActive] = useState(false);
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    let interval: number | undefined;
    if (isInterviewSessionActive && timer > 0) {
      interval = window.setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0 && isInterviewSessionActive) {
      handleNextQuestion();
    }
    return () => clearInterval(interval);
  }, [isInterviewSessionActive, timer]);

  const handleNextQuestion = async () => {
    const currentAnswer = {
      question: questions[currentQuestionIndex].Question,
      answer: userAnswer || "No answer provided."
    };

    const updatedAnswers = [...answers, currentAnswer];
    setAnswers(updatedAnswers);

    if (currentQuestionIndex < questions.length - 1 && updatedAnswers.length < 5) {
      setCurrentQuestionIndex(prev => prev + 1);
      setTimer(180);
      setUserAnswer('');
    } else {
      // Interview finished or reached 5 questions
      setIsInterviewSessionActive(false);
      await handleEvaluateInterview(updatedAnswers);
    }
  };

  const handleEvaluateInterview = async (finalAnswers: InterviewAnswer[]) => {
    setIsEvaluating(true);
    setView('interview-results');
    try {
      const response = await fetch('/api/evaluate-interview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ answers: finalAnswers }),
      });

      if (!response.ok) {
        throw new Error('Failed to evaluate interview');
      }

      const data = await response.json();
      // The webhook returns an array [ { ...scores } ]
      const result = Array.isArray(data) ? data[0] : data;
      setEvaluationResult(result);
    } catch (err: any) {
      console.error('Error evaluating interview:', err);
      setError('Failed to evaluate your interview. Please try again.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleApply = (index: number) => {
    setAppliedJobs(prev => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  };

  const handleStartMockInterview = (job: Job) => {
    setSelectedJobForInterview(job);
    setView('interview');
  };

  const handlePrepareForInterview = (job: Job) => {
    setSelectedJobForInterview(job);
    setView('prepare');
  };

  const PREP_MATERIALS = [
    {
      title: "Remove Nth Node From End of List",
      url: "https://leetcode.com/problems/remove-nth-node-from-end-of-list/description/",
      tag: "Coding Practice",
      icon: <Code className="w-4 h-4" />,
      color: "bg-blue-50 text-blue-700 border-blue-100"
    },
    {
      title: "Substring with Concatenation of All Words",
      url: "https://leetcode.com/problems/substring-with-concatenation-of-all-words/description/",
      tag: "Coding Practice",
      icon: <Code className="w-4 h-4" />,
      color: "bg-blue-50 text-blue-700 border-blue-100"
    },
    {
      title: "Parameter-Efficient Fine-Tuning (PEFT)",
      url: "https://huggingface.co/docs/peft/en/index",
      tag: "Reading Material",
      icon: <BookOpen className="w-4 h-4" />,
      color: "bg-emerald-50 text-emerald-700 border-emerald-100"
    },
    {
      title: "Speech-to-text Diarization",
      url: "https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-stt-diarization?tabs=windows&pivots=programming-language-rest",
      tag: "Reading Material",
      icon: <BookOpen className="w-4 h-4" />,
      color: "bg-emerald-50 text-emerald-700 border-emerald-100"
    },
    {
      title: "Gemma 4-31B-it Model",
      url: "https://huggingface.co/google/gemma-4-31B-it",
      tag: "Project Ideas",
      icon: <Lightbulb className="w-4 h-4" />,
      color: "bg-amber-50 text-amber-700 border-amber-100"
    }
  ];

  const handleFinalStartInterview = async () => {
    if (!selectedJobForInterview) return;
    
    setInterviewLoading(true);
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    try {
      // Start the processing in the background
      const processingPromise = (async () => {
        const response = await fetch('/api/start-interview', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: selectedJobForInterview["Job Title"],
            description: selectedJobForInterview["Job Description"]
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to start interview');
        }

        return await response.json();
      })();

      // Controlled message sequence
      setInterviewLoadingMessage("Finding Company Information.......");
      await wait(3000);
      
      setInterviewLoadingMessage("Analyzing the current job requirements");
      await wait(3000);
      
      setInterviewLoadingMessage("Finding Previous Questions by the Company........");
      await wait(3000);

      setInterviewLoadingMessage("Finding gaps in your resume........");
      await wait(3000);

      // Wait for the background process to finish
      const data = await processingPromise;
      
      // Final message before starting the session
      setInterviewLoadingMessage("Preparing questions for you to practice........");
      await wait(3000);

      console.log('Interview started:', data);
      
      const questionList = Array.isArray(data) ? data : [data];
      if (questionList.length > 0 && questionList[0].Question) {
        setQuestions(questionList);
        setCurrentQuestionIndex(0);
        setTimer(180);
        setUserAnswer('');
        setAnswers([]);
        setEvaluationResult(null);
        setIsInterviewSessionActive(true);
      } else {
        throw new Error('No questions received from the service');
      }
    } catch (err: any) {
      console.error('Error starting interview:', err);
      alert('Failed to start the interview. Please try again.');
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const extractTextFromPdf = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    
    return fullText;
  };

  const handleContinue = async () => {
    if (!file) return;
    
    setLoading(true);
    setError(null);
    
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    try {
      // Start the processing in the background
      const processingPromise = (async () => {
        console.log('Starting resume processing for file:', file.name);
        let text = '';
        
        try {
          if (file.type === 'application/pdf') {
            text = await extractTextFromPdf(file);
          } else {
            text = await file.text();
          }
        } catch (pdfErr) {
          console.error('PDF Extraction failed:', pdfErr);
          throw new Error('Could not read the PDF content. Please ensure it is a valid PDF file.');
        }

        if (!text || text.trim().length === 0) {
          throw new Error('The resume appears to be empty or unreadable.');
        }

        const response = await fetch('/api/analyze-resume', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ resumeText: text }),
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'No error details');
          throw new Error(`Server error (${response.status}). The job matching service is currently unavailable.`);
        }

        return await response.json();
      })();

      // Controlled message sequence
      setLoadingMessage("Reading your resume...");
      await wait(2000);
      
      setLoadingMessage("Understanding your experience...");
      await wait(2000);
      
      setLoadingMessage("Analyzing your skills...");
      await wait(2000);

      setLoadingMessage("Searching Linkedin, Indeed, Naukri.com......");
      await wait(2000);

      // Wait for the background process to finish
      const data = await processingPromise;
      
      // Final message before showing results
      setLoadingMessage("Finding the best jobs for you...");
      await wait(2000);

      const jobList = Array.isArray(data) ? data : [data];
      
      if (jobList.length === 0 || !jobList[0]["Job Title"]) {
        if (data.message || data.error) {
          throw new Error(data.message || data.error);
        }
      }

      setJobs(jobList);
      setView('results');
    } catch (err: any) {
      console.error('Detailed error in handleContinue:', err);
      setError(err.message || 'An unexpected error occurred while processing your resume.');
    } finally {
      setLoading(false);
    }
  };

  const getMatchColor = (match: number) => {
    if (match > 90) return '#A855F7'; // Bright Purple
    if (match > 60) return '#22C55E'; // Green
    if (match > 35) return '#EAB308'; // Yellow
    return '#EF4444'; // Red
  };

  const CircularProgress = ({ percentage }: { percentage: number }) => {
    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    const color = getMatchColor(percentage);

    return (
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="24"
            cy="24"
            r={radius}
            stroke="currentColor"
            strokeWidth="4"
            fill="transparent"
            className="text-slate-100"
          />
          <circle
            cx="24"
            cy="24"
            r={radius}
            stroke={color}
            strokeWidth="4"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <span className="absolute text-[10px] font-bold text-slate-700">{percentage}%</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-purple-100 selection:text-purple-900">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
            <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-purple-600 rounded-lg flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-yellow-500">
              Capabl Jobs
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#" className="hover:text-purple-600 transition-colors">Browse Jobs</a>
            <a href="#" className="hover:text-purple-600 transition-colors">Companies</a>
            <a href="#" className="hover:text-purple-600 transition-colors">Salaries</a>
          </div>
        </div>
      </nav>

      <main className="pt-16">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32"
            >
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-8">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-50 border border-yellow-100 text-yellow-700 text-xs font-bold uppercase tracking-wider">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500"></span>
                    </span>
                    New: AI-Powered Matching
                  </div>
                  <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]">
                    Find your <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-yellow-500">dream career</span> in minutes.
                  </h1>
                  <p className="text-xl text-slate-600 max-w-lg leading-relaxed">
                    Capabl Jobs connects the world's most innovative companies with the brightest talent. 
                    Skip the generic boards and find where you truly belong.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={() => setView('upload')}
                      className="group relative px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl font-semibold text-lg shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                    >
                      Find Jobs 
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button className="px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-2xl font-semibold text-lg hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
                      How it works
                    </button>
                  </div>
                  <div className="flex items-center gap-4 pt-4">
                    <div className="flex -space-x-3">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-slate-100 overflow-hidden">
                          <img 
                            src={`https://picsum.photos/seed/user${i}/100/100`} 
                            alt="User" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-slate-500 font-medium">
                      Joined by <span className="text-slate-900 font-bold">10,000+</span> professionals this month
                    </p>
                  </div>
                </div>

                <div className="relative hidden lg:block">
                  <div className="absolute -top-20 -right-20 w-64 h-64 bg-yellow-200/30 blur-3xl rounded-full"></div>
                  <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-200/30 blur-3xl rounded-full"></div>
                  
                  <div className="relative bg-white rounded-[2rem] border border-slate-100 shadow-2xl p-8 space-y-6 overflow-hidden">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center">
                          <Search className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">Recent Searches</h3>
                          <p className="text-xs text-slate-500">Based on your profile</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {[
                        { title: 'Senior Product Designer', company: 'Linear', location: 'Remote', color: 'bg-purple-50' },
                        { title: 'Frontend Engineer', company: 'Vercel', location: 'San Francisco', color: 'bg-yellow-50' },
                        { title: 'Marketing Lead', company: 'Notion', location: 'New York', color: 'bg-slate-50' }
                      ].map((job, idx) => (
                        <div key={idx} className={`p-4 rounded-2xl ${job.color} border border-transparent hover:border-slate-200 transition-all cursor-pointer group`}>
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-bold text-slate-900 group-hover:text-purple-600 transition-colors">{job.title}</h4>
                              <p className="text-sm text-slate-600">{job.company} • {job.location}</p>
                            </div>
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm">
                              <ChevronRight className="w-4 h-4 text-slate-400" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="max-w-3xl mx-auto px-4 py-20"
            >
              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl p-8 md:p-12 space-y-10 min-h-[500px] flex flex-col justify-center">
                {loading ? (
                  <div className="text-center space-y-8 py-12 animate-in fade-in duration-500">
                    <div className="relative w-24 h-24 mx-auto">
                      <div className="absolute inset-0 bg-purple-100 rounded-full animate-ping opacity-25" />
                      <div className="relative w-24 h-24 bg-purple-600 rounded-full flex items-center justify-center shadow-xl shadow-purple-100">
                        <Loader2 className="w-10 h-10 text-white animate-spin" />
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h2 className="text-3xl font-extrabold text-slate-900">{loadingMessage}</h2>
                      <div className="flex justify-center gap-2">
                        {[0, 1, 2].map((i) => (
                          <motion.div
                            key={i}
                            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                            transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                            className="w-3 h-3 bg-purple-600 rounded-full"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-slate-500 max-w-xs mx-auto">
                      Our AI is working hard to find the perfect match for your career goals.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="text-center space-y-4">
                      <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-purple-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-purple-100">
                        <Upload className="w-10 h-10 text-white" />
                      </div>
                      <h2 className="text-3xl font-extrabold text-slate-900">Upload your resume</h2>
                      <p className="text-slate-600 max-w-md mx-auto">
                        Our AI will analyze your experience and match you with the most relevant job opportunities instantly.
                      </p>
                    </div>

                    <div className="relative">
                      <input
                        type="file"
                        id="resume-upload"
                        className="hidden"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFileChange}
                      />
                      <label
                        htmlFor="resume-upload"
                        className={`block w-full border-2 border-dashed rounded-[2rem] p-12 text-center cursor-pointer transition-all ${
                          file 
                            ? 'border-purple-600 bg-purple-50/50' 
                            : 'border-slate-200 hover:border-purple-400 hover:bg-slate-50'
                        }`}
                      >
                        <div className="space-y-4">
                          {file ? (
                            <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                                <FileText className="w-8 h-8 text-purple-600" />
                              </div>
                              <p className="text-lg font-bold text-slate-900">{file.name}</p>
                              <p className="text-sm text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                              <button 
                                onClick={(e) => {
                                  e.preventDefault();
                                  setFile(null);
                                }}
                                className="mt-4 text-sm font-semibold text-red-500 hover:text-red-600 flex items-center gap-1"
                              >
                                <X className="w-4 h-4" /> Remove
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                                <Upload className="w-8 h-8 text-slate-400" />
                              </div>
                              <div>
                                <p className="text-lg font-bold text-slate-900">Click to upload or drag and drop</p>
                                <p className="text-sm text-slate-500">PDF, DOC, DOCX up to 10MB</p>
                              </div>
                            </>
                          )}
                        </div>
                      </label>
                    </div>

                    {error && (
                      <p className="text-center text-sm font-medium text-red-500 bg-red-50 py-2 rounded-xl border border-red-100">
                        {error}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-4">
                      <button 
                        onClick={() => setView('home')}
                        className="flex-1 px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-2xl font-semibold hover:bg-slate-50 transition-all"
                      >
                        Back to Home
                      </button>
                      <button 
                        onClick={handleContinue}
                        disabled={!file}
                        className={`flex-1 px-8 py-4 rounded-2xl font-semibold transition-all shadow-lg flex items-center justify-center gap-2 ${
                          file
                            ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-0.5' 
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                        }`}
                      >
                        Continue to Jobs
                      </button>
                    </div>

                    <p className="text-center text-xs text-slate-400">
                      By uploading, you agree to our Terms of Service and Privacy Policy. 
                      Your data is encrypted and secure.
                    </p>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {view === 'results' && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto px-4 py-20 space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900">Recommended Jobs</h2>
                  <p className="text-slate-600 mt-2">Based on your resume analysis</p>
                </div>
                <button 
                  onClick={() => setView('upload')}
                  className="px-6 py-3 bg-white text-slate-900 border border-slate-200 rounded-2xl font-semibold hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Upload New Resume
                </button>
              </div>

              <div className="space-y-4">
                {jobs.length > 0 ? (
                  jobs.map((job, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`bg-white rounded-3xl border transition-all overflow-hidden ${
                        expandedJob === index ? 'border-purple-200 shadow-xl' : 'border-slate-100 hover:border-purple-100 shadow-sm'
                      }`}
                    >
                      <div 
                        className="p-6 cursor-pointer flex items-center justify-between gap-4"
                        onClick={() => setExpandedJob(expandedJob === index ? null : index)}
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <CircularProgress percentage={job["Job Match"]} />
                          <div className="min-w-0">
                            <h3 className="text-xl font-bold text-slate-900 truncate">{job["Job Title"]}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
                                <CheckCircle2 className="w-3 h-3" /> AI Match
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {expandedJob === index ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                        </div>
                      </div>

                      <AnimatePresence>
                        {expandedJob === index && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-slate-50"
                          >
                            <div className="p-6 pt-0 space-y-6">
                              <div className="space-y-3">
                                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Job Description</h4>
                                <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                                  {job["Job Description"]}
                                </p>
                              </div>
                              
                              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                                <a 
                                  href={job["Job Link"]} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  onClick={() => handleApply(index)}
                                  className="w-full sm:w-auto px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                                >
                                  Apply Now <ExternalLink className="w-4 h-4" />
                                </a>
                                {appliedJobs.has(index) && (
                                  <>
                                    <motion.button 
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      onClick={() => handlePrepareForInterview(job)}
                                      className="w-full sm:w-auto px-8 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                                    >
                                      Prepare for the Interview <BarChart3 className="w-4 h-4" />
                                    </motion.button>
                                    <motion.button 
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      onClick={() => handleStartMockInterview(job)}
                                      className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-slate-900 rounded-2xl font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                                    >
                                      Start Mock Interview <MessageSquare className="w-4 h-4" />
                                    </motion.button>
                                  </>
                                )}
                                <div className="flex items-center gap-2 px-4 py-3 bg-purple-50 rounded-2xl border border-purple-100">
                                  <div className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
                                  <span className="text-sm font-bold text-purple-700">{job["Job Match"]}% Match Score</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-20 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                    <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900">No jobs found</h3>
                    <p className="text-slate-500">Try uploading a different resume or check back later.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'interview' && (
            <motion.div
              key="interview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`min-h-[calc(100vh-4rem)] flex items-center justify-center py-20 px-4 transition-colors duration-500 ${isInterviewSessionActive ? 'bg-emerald-100/30' : 'bg-emerald-50/50'}`}
            >
              {!isInterviewSessionActive ? (
                <div className="max-w-2xl w-full bg-white rounded-[2.5rem] border border-emerald-100 shadow-2xl p-8 md:p-12 space-y-8 text-center">
                  <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-100">
                    <MessageSquare className="w-10 h-10 text-white" />
                  </div>
                  
                  <div className="space-y-4">
                    <h2 className="text-4xl font-extrabold text-slate-900">Start Interview</h2>
                    <p className="text-slate-600 text-lg">
                      You're about to start a mock interview for:
                    </p>
                    <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 inline-block">
                      <h3 className="text-2xl font-bold text-emerald-700">{selectedJobForInterview?.["Job Title"]}</h3>
                    </div>
                  </div>

                  <div className="pt-8 flex flex-col sm:flex-row gap-4 justify-center">
                    {interviewLoading ? (
                      <div className="w-full space-y-6 py-4">
                        <div className="flex flex-col items-center gap-4">
                          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
                          <motion.p 
                            key={interviewLoadingMessage}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-xl font-bold text-slate-800"
                          >
                            {interviewLoadingMessage}
                          </motion.p>
                        </div>
                        <div className="flex justify-center gap-2">
                          {[0, 1, 2].map((i) => (
                            <motion.div
                              key={i}
                              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                              transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                              className="w-2 h-2 bg-emerald-600 rounded-full"
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <button 
                          onClick={() => setView('results')}
                          className="px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-2xl font-semibold hover:bg-slate-50 transition-all"
                        >
                          Cancel
                        </button>
                        <button 
                          onClick={handleFinalStartInterview}
                          className="px-12 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                        >
                          Start Interview
                        </button>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-slate-400">
                    Our AI will simulate a real interview experience based on the job description.
                  </p>
                </div>
              ) : (
                <div className="max-w-3xl w-full bg-white rounded-[2.5rem] border border-emerald-100 shadow-2xl p-8 md:p-12 space-y-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                        Question {currentQuestionIndex + 1} of {questions.length}
                      </div>
                      <div className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold uppercase tracking-wider">
                        {questions[currentQuestionIndex]?.Level}
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 font-mono font-bold ${timer < 30 ? 'text-red-500 animate-pulse' : 'text-slate-600'}`}>
                      <Loader2 className={`w-4 h-4 ${timer > 0 ? 'animate-spin' : ''}`} />
                      {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                      {questions[currentQuestionIndex]?.Question}
                    </h3>
                    
                    <div className="space-y-4">
                      <label className="block text-sm font-bold text-slate-400 uppercase tracking-wider">Your Response</label>
                      <textarea
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        placeholder="Type your answer here..."
                        className="w-full h-48 p-6 bg-slate-50 border border-slate-100 rounded-3xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all resize-none text-lg"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      onClick={handleNextQuestion}
                      className="px-10 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:-translate-y-0.5 transition-all flex items-center gap-2"
                    >
                      {currentQuestionIndex === questions.length - 1 ? 'Finish Interview' : 'Next Question'}
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === 'interview-results' && (
            <motion.div
              key="interview-results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center py-20 px-4"
            >
              <div className="max-w-4xl w-full bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden">
                {isEvaluating ? (
                  <div className="p-12 text-center space-y-8">
                    <div className="relative w-24 h-24 mx-auto">
                      <div className="absolute inset-0 bg-purple-100 rounded-full animate-ping opacity-25" />
                      <div className="relative w-24 h-24 bg-purple-500 rounded-full flex items-center justify-center shadow-xl">
                        <BarChart3 className="w-10 h-10 text-white animate-bounce" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h2 className="text-3xl font-extrabold text-slate-900">Evaluating Your Performance</h2>
                      <p className="text-slate-500 text-lg max-w-md mx-auto">
                        Our AI is analyzing your responses across multiple dimensions. This will just take a moment...
                      </p>
                    </div>
                    <div className="flex justify-center gap-2">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ scale: [1, 1.5, 1] }}
                          transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                          className="w-3 h-3 bg-purple-500 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                ) : evaluationResult ? (
                  <div className="flex flex-col md:flex-row">
                    {/* Left Panel: Pass/Fail Status */}
                    <div className={`md:w-1/3 p-12 text-center flex flex-col justify-center items-center space-y-6 ${
                      Number(evaluationResult["Technical Knowlegde"]) >= 60 ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white'
                    }`}>
                      {Number(evaluationResult["Technical Knowlegde"]) >= 60 ? (
                        <>
                          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-sm">
                            <Trophy className="w-10 h-10 text-white" />
                          </div>
                          <div className="space-y-2">
                            <h2 className="text-3xl font-black uppercase tracking-tighter">Interview Passed</h2>
                            <p className="text-emerald-100 font-medium">
                              Congratulations! You've demonstrated exceptional skills and potential.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center backdrop-blur-sm">
                            <Frown className="w-10 h-10 text-white" />
                          </div>
                          <div className="space-y-2">
                            <h2 className="text-3xl font-black uppercase tracking-tighter">Interview Failed</h2>
                            <p className="text-slate-400 font-medium">
                              Don't be discouraged. Every interview is a learning opportunity on your path to success.
                            </p>
                          </div>
                        </>
                      )}
                      <button
                        onClick={() => setView('results')}
                        className="mt-8 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-all flex items-center gap-2 border border-white/20"
                      >
                        <RefreshCcw className="w-4 h-4" /> Try Another Job
                      </button>
                    </div>

                    {/* Right Panel: Detailed Scores */}
                    <div className="md:w-2/3 p-12 space-y-8">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                          <Award className="w-5 h-5 text-purple-500" /> Performance Breakdown
                        </h3>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Score / 100</span>
                      </div>

                      <div className="space-y-6">
                        {Object.entries(evaluationResult).map(([category, score]) => (
                          <div key={category} className="space-y-2">
                            <div className="flex justify-between items-end">
                              <span className="text-sm font-bold text-slate-600">{category}</span>
                              <span className="text-lg font-black text-slate-900">{score}</span>
                            </div>
                            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${score}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className={`h-full rounded-full ${
                                  Number(score) >= 80 ? 'bg-purple-500' :
                                  Number(score) >= 60 ? 'bg-emerald-500' :
                                  Number(score) >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-6 border-t border-slate-100">
                        <div className="p-4 bg-slate-50 rounded-2xl flex items-start gap-4">
                          <div className="p-2 bg-white rounded-lg shadow-sm">
                            <MessageSquare className="w-4 h-4 text-slate-400" />
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            These scores are generated by our AI based on the technical accuracy, depth, and clarity of your responses during the mock interview.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center space-y-6">
                    <p className="text-red-500 font-bold">{error || 'An unexpected error occurred.'}</p>
                    <button
                      onClick={() => setView('results')}
                      className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold"
                    >
                      Back to Jobs
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'prepare' && (
            <motion.div
              key="prepare"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto px-4 py-20 space-y-8"
            >
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setView('results')}
                  className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div>
                  <h2 className="text-3xl font-extrabold text-slate-900">Preparation Material</h2>
                  <p className="text-slate-500">Curated resources for {selectedJobForInterview?.["Job Title"]}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {PREP_MATERIALS.map((material, idx) => (
                  <motion.a
                    key={idx}
                    href={material.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className="group bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:border-purple-100 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${material.color}`}>
                        {material.icon}
                        {material.tag}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-purple-600 transition-colors leading-tight">
                        {material.title}
                      </h3>
                    </div>
                    <div className="mt-6 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">External Resource</span>
                      <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-purple-500 transition-colors">
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-white" />
                      </div>
                    </div>
                  </motion.a>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500">© 2026 Capabl Jobs. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
