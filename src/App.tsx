import { AuthProvider } from './context/AuthContext';
import { KanbanBoard } from './components/KanbanBoard';

export default function App() {
  return (
    <AuthProvider>
      <KanbanBoard />
    </AuthProvider>
  );
}
