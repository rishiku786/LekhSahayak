import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';

const ChatWidget = ({ trackingId }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: t('chat.welcome'), sender: 'bot' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { text: userMsg, sender: 'user' }]);
    setLoading(true);

    try {
      const res = await api.post('/chat', {
        trackingId,
        question: userMsg,
      });
      setMessages((prev) => [...prev, { text: res.data.response, sender: 'bot' }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { text: t('chat.error'), sender: 'bot', isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t('chat.support_title')}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center bg-[#2457E6] hover:bg-[#1746C5] text-white z-40 shadow-lg transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-[340px] sm:w-[360px] h-[490px] rounded-3xl flex flex-col z-40 overflow-hidden bg-white border border-[#D2DAE6] shadow-lg">
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-4 bg-[#102443] text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#2457E6]">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm">{t('chat.support_title')}</h3>
                <p className="text-[11px] text-[#B8C4D6]">{t('chat.online')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
              className="p-1.5 rounded-lg text-[#B8C4D6] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-[#FFFCF5]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center mr-2 shrink-0 mt-1 bg-[#EAF3FF] border border-[#CFE2FF]">
                    <Bot className="w-3.5 h-3.5 text-[#2457E6]" />
                  </div>
                )}

                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'rounded-br-sm bg-[#2457E6] text-white'
                      : msg.isError
                      ? 'rounded-bl-sm bg-[#FDF2F2] text-[#C63737] border border-[#F5C6C6]'
                      : 'rounded-bl-sm bg-white text-[#102443] border border-[#E3E7EE]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-2xl bg-white border border-[#E3E7EE] text-xs text-[#58677C]">
                  {t('chat.typing')}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-[#E3E7EE] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chat.placeholder')}
              disabled={loading}
              className="input-paper flex-grow px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-[#2457E6] hover:bg-[#1746C5] text-white flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
