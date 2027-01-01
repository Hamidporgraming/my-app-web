import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Platform,
  Vibration,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TASKS_KEY = '@daily_focus_tasks';
const STREAK_KEY = '@daily_focus_streak';

export default function App() {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState('focus');
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState('');
  const [streak, setStreak] = useState({ count: 0, lastDate: null });
  const audioCtxRef = useRef(null);

  const getToday = () => new Date().toISOString().split('T')[0];

  const getYesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  };

  const unlockAudio = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    }
  };

  const triggerAlert = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        unlockAudio();
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
      } catch (e) {}
    } else {
      Vibration.vibrate([0, 400, 200, 400]);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedTasks = await AsyncStorage.getItem(TASKS_KEY);
        if (savedTasks) setTasks(JSON.parse(savedTasks));

        const savedStreak = await AsyncStorage.getItem(STREAK_KEY);
        if (savedStreak) {
          const parsed = JSON.parse(savedStreak);
          const today = getToday();
          const yesterday = getYesterday();
          if (parsed.lastDate === today || parsed.lastDate === yesterday) {
            setStreak(parsed);
          } else {
            setStreak({ count: 0, lastDate: null });
          }
        }
      } catch (e) {}
    };
    loadData();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks)).catch(() => {});
  }, [tasks]);

  const recordDailyStreak = () => {
    const today = getToday();
    if (streak.lastDate === today) return;
    const newCount = streak.lastDate === getYesterday() ? streak.count + 1 : 1;
    const updated = { count: newCount, lastDate: today };
    setStreak(updated);
    AsyncStorage.setItem(STREAK_KEY, JSON.stringify(updated)).catch(() => {});
  };

  useEffect(() => {
    let interval = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && secondsLeft === 0) {
      setIsRunning(false);
      triggerAlert();
      if (mode === 'focus') {
        recordDailyStreak();
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft, mode]);

  const switchMode = (newMode) => {
    setIsRunning(false);
    setMode(newMode);
    setSecondsLeft(newMode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const toggleTimer = () => {
    unlockAudio();
    setIsRunning(!isRunning);
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const addTask = () => {
    if (!input.trim() || tasks.length >= 3) return;
    setTasks([...tasks, { id: Date.now(), text: input.trim(), done: false }]);
    setInput('');
  };

  const toggleTask = (id) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.header}>Daily Focus</Text>
          <View style={styles.streakBadge}>
            <Text style={styles.streakText}>🔥 {streak.count}d</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'focus' && styles.modeActive]}
              onPress={() => switchMode('focus')}
            >
              <Text style={styles.modeText}>Focus (25m)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'break' && styles.modeActive]}
              onPress={() => switchMode('break')}
            >
              <Text style={styles.modeText}>Break (5m)</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.timer}>{formatTime(secondsLeft)}</Text>

          <View style={styles.controls}>
            <TouchableOpacity
              style={[styles.btn, isRunning ? styles.pauseBtn : styles.startBtn]}
              onPress={toggleTimer}
            >
              <Text style={styles.btnText}>{isRunning ? 'Pause' : 'Start'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => switchMode(mode)}
            >
              <Text style={styles.btnText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testBtn} onPress={triggerAlert}>
              <Text style={styles.btnText}>🔔</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Today's Top 3 ({tasks.filter((t) => t.done).length}/3)
          </Text>

          {tasks.length < 3 && (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Add a must-do task..."
                placeholderTextColor="#777"
                value={input}
                onChangeText={setInput}
                onSubmitEditing={addTask}
              />
              <TouchableOpacity style={styles.addBtn} onPress={addTask}>
                <Text style={styles.btnText}>+</Text>
              </TouchableOpacity>
            </View>
          )}

          {tasks.length === 0 ? (
            <Text style={styles.emptyText}>Add up to 3 priorities for today.</Text>
          ) : (
            tasks.map((task) => (
              <View key={task.id} style={styles.taskRow}>
                <TouchableOpacity
                  style={styles.taskMain}
                  onPress={() => toggleTask(task.id)}
                >
                  <View style={[styles.checkbox, task.done && styles.checked]} />
                  <Text style={[styles.taskText, task.done && styles.taskDone]}>
                    {task.text}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteTask(task.id)}>
                  <Text style={styles.deleteText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  container: {
    padding: 20,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  streakBadge: {
    backgroundColor: '#1E293B',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  streakText: {
    color: '#FBBF24',
    fontWeight: 'bold',
    fontSize: 16,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  modeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 15,
  },
  modeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#334155',
  },
  modeActive: {
    backgroundColor: '#3B82F6',
  },
  modeText: {
    color: '#F8FAFC',
    fontWeight: '600',
  },
  timer: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#F8FAFC',
    textAlign: 'center',
    marginVertical: 15,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
  },
  startBtn: {
    backgroundColor: '#10B981',
  },
  pauseBtn: {
    backgroundColor: '#F59E0B',
  },
  resetBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#475569',
  },
  testBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#334155',
  },
  btnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    backgroundColor: '#0F172A',
    color: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    fontSize: 15,
  },
  addBtn: {
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 10,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  taskMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3B82F6',
    marginRight: 12,
  },
  checked: {
    backgroundColor: '#3B82F6',
  },
  taskText: {
    color: '#F8FAFC',
    fontSize: 16,
    flexShrink: 1,
  },
  taskDone: {
    textDecorationLine: 'line-through',
    color: '#64748B',
  },
  deleteText: {
    color: '#EF4444',
    fontSize: 18,
    paddingLeft: 10,
  },
});
