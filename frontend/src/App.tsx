import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Home from './pages/Home';
import Status from './pages/Status';

function App() {
  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/status/:jobId" element={<Status />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}

export default App;
