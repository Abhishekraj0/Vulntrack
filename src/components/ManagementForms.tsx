import React, { useState } from 'react';
import { Plus, X, Server, Database, Package } from 'lucide-react';
import { Microservice } from '../types';
import { cn } from '../lib/utils';

interface Props {
  onSuccess: () => void;
  services: Microservice[];
}

export const ManagementForms: React.FC<Props> = ({ onSuccess, services }) => {
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showDepForm, setShowDepForm] = useState(false);

  const [serviceData, setServiceData] = useState({
    id: '',
    name: '',
    language: '',
    type: 'service' as const
  });

  const [depData, setDepData] = useState({
    sourceId: '',
    targetId: '',
    type: 'calls'
  });

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // We'll use the ingest API but for a single service
      await fetch('/api/ingest/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: serviceData.id,
          sourceName: serviceData.name,
          dependencies: [] // Just adding the service itself
        })
      });
      // Update language if provided (the ingest API might need a tweak or we just use a direct update)
      // For now, let's just assume the ingest API handles basic creation
      setShowServiceForm(false);
      setServiceData({ id: '', name: '', language: '', type: 'service' });
      onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDep = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/ingest/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: depData.sourceId,
          dependencies: [
            { 
              targetId: depData.targetId, 
              type: depData.type,
              targetType: services.find(s => s.id === depData.targetId)?.type || 'service'
            }
          ]
        })
      });
      setShowDepForm(false);
      setDepData({ sourceId: '', targetId: '', type: 'calls' });
      onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex gap-4 mb-6">
      <button 
        onClick={() => setShowServiceForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
      >
        <Plus className="w-4 h-4 text-indigo-600" />
        Add Application/Node
      </button>
      <button 
        onClick={() => setShowDepForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
      >
        <Plus className="w-4 h-4 text-indigo-600" />
        Add Dependency
      </button>

      {/* Service Form Modal */}
      {showServiceForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Add New Node</h3>
              <button onClick={() => setShowServiceForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddService} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Node ID (unique)</label>
                <input 
                  required
                  type="text" 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="e.g. auth-service"
                  value={serviceData.id}
                  onChange={e => setServiceData({...serviceData, id: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Display Name</label>
                <input 
                  required
                  type="text" 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="e.g. Authentication Service"
                  value={serviceData.name}
                  onChange={e => setServiceData({...serviceData, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'service', icon: Server, label: 'Service' },
                    { id: 'database', icon: Database, label: 'DB' },
                    { id: 'package', icon: Package, label: 'Package' }
                  ].map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setServiceData({...serviceData, type: t.id as any})}
                      className={cn(
                        "flex flex-col items-center gap-2 p-3 rounded-xl border transition-all",
                        serviceData.type === t.id ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                      )}
                    >
                      <t.icon className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20">
                Add Node
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Dependency Form Modal */}
      {showDepForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Add Dependency Connection</h3>
              <button onClick={() => setShowDepForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddDep} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Source Node</label>
                <select 
                  required
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={depData.sourceId}
                  onChange={e => setDepData({...depData, sourceId: e.target.value})}
                >
                  <option value="">Select source...</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="flex justify-center py-2">
                <div className="w-px h-8 bg-slate-200 relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-1 rounded-full border border-slate-200">
                    <Plus className="w-3 h-3 text-slate-400" />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Node (Dependency)</label>
                <select 
                  required
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={depData.targetId}
                  onChange={e => setDepData({...depData, targetId: e.target.value})}
                >
                  <option value="">Select target...</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Connection Type</label>
                <select 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={depData.type}
                  onChange={e => setDepData({...depData, type: e.target.value})}
                >
                  <option value="calls">Calls (Service to Service)</option>
                  <option value="uses_package">Uses Package</option>
                  <option value="uses_db">Uses Database</option>
                </select>
              </div>
              <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20">
                Create Connection
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
