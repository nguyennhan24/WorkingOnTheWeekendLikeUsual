import React from 'react';
import { data } from 'react-router-dom';
import NhanImg from '../../assets/NhanNguyen.jpg';
import MinhImg from '../../assets/PhamMinh.jpg';
import TrungImg from '../../assets/ThanhTrung.jpg';
import DungImg from '../../assets/DucDung.png';

const founders = [
  { name: "Nhan Nguyen", role: "Founder", desc: "Leading the vision for Multi-Agent systems and RAG optimization. Human-centric AI specialist focused on deep learning and complex reasoning.", img: NhanImg },
  { name: "Minh Pham", role: "CTO", desc: "SpecialNist in Vector Embeddings and semantic search. Bridging the gap between raw data and true contextual understanding through prompt engineering.", img: MinhImg },
  { name: "Dung Duc", role: "CTO", desc: "Master of Dockerization and system architecture. Ensuring high-speed data processing and robust reliability for thousands of concurrent users.", img: DungImg },
  { name: "Trung Pham", role: "CEO", desc: "Trung", img: TrungImg },
];

export default function FoundersPage() {
  return (
    <div className="flex flex-col items-center py-12 px-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-16">
        <span className="text-4xl"></span>
        <h1 className="text-5xl font-bold text-zinc-900 dark:text-white">Our team</h1>
      </div>

      {/* Grid 4 người */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl">
        {founders.map((person, idx) => (
          <div key={idx} className="flex flex-col items-center text-center">
            {/* Khối ảnh và Badge */}
            <div className="relative mb-6">
              <img 
                src={person.img} 
                alt={person.name}
                className="w-full aspect-[4/5] object-cover rounded-[32px] bg-zinc-100" 
              />
              {/* Badge chức danh */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white px-6 py-2 rounded-full shadow-md whitespace-nowrap">
                <span className="text-[11px] font-bold text-black uppercase tracking-wider">
                  {person.role}
                </span>
              </div>
            </div>

            {/* Thông tin */}
            <h3 className="text-2xl font-bold text-[#white] mb-3">{person.name}</h3>
            <p className="text-zinc-600 dark:text-zinc-500 text-sm leading-relaxed px-4">
              {person.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}