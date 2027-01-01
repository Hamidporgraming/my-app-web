import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    let interval = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (secondsLeft === 0) {
      setIsRunning(false);
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft]);

  const switchMode = (newMode) => {
    setIsRunning(false);
    setMode(newMode);
    setSecondsLeft(newMode === 'focus' ? 25 * 60 : 5 * 60);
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
        <Text style={styles.header}>Daily Focus</Text>

        {/* Timer Card */}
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
              onPress={() => setIsRunning(!isRunning)}
            >
              <Text style={styles.btnText}>{isRunning ? 'Pause' : 'Start'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => switchMode(mode)}
            >
              <Text style={styles.btnText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Top 3 Tasks Card */}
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
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 20,
    textAlign: 'center',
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
