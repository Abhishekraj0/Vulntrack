import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Network, ShieldAlert, Activity, GitBranch, Search, AlertTriangle } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { VulnerabilityList } from './components/VulnerabilityList';
import { DependencyGraph } from './components/DependencyGraph';
import { ManagementForms } from './components/ManagementForms';
import { Microservice, Vulnerability, Dependency, GraphNode } from './types';
import { cn } from './lib/utils';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'graph' | 'reports'>('dashboard');
  const [services, setServices] = useState<Microservice[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [impactedIds, setImpactedIds] = useState<Set<string>>(new Set());
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sRes, vRes, dRes] = await Promise.all([
        fetch('/api/microservices'),
        fetch('/api/vulnerabilities'),
        fetch('/api/dependencies')
      ]);
      setServices(await sRes.json());
      setVulnerabilities(await vRes.json());
      setDependencies(await dRes.json());
    } catch (err) {
      console.error("Failed to fetch data", err);
    }
  };

  const calculateImpact = (nodeId: string) => {
    const impacted = new Set<string>();
    const queue = [nodeId];
    impacted.add(nodeId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      // Find what calls this service or uses this package
      const dependents = dependencies
        .filter(d => d.target_id === currentId)
        .map(d => d.source_id);
      
      for (const depId of dependents) {
        if (!impacted.has(depId)) {
          impacted.add(depId);
          queue.push(depId);
        }
      }
    }
    setImpactedIds(impacted);
  };

  const handleNodeClick = (node: GraphNode) => {
    setSelectedNode(node);
    calculateImpact(node.id);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-3 text-indigo-600 mb-8">
            <ShieldAlert className="w-8 h-8" />
            <h1 className="text-xl font-bold tracking-tight text-slate-900">VulnTrack</h1>
          </div>
          
          <nav className="space-y-1">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                activeTab === 'dashboard' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <LayoutDashboard className="w-5 h-5" />
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('graph')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                activeTab === 'graph' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Network className="w-5 h-5" />
              Dependency Graph
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                activeTab === 'reports' ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Activity className="w-5 h-5" />
              Activity Reports
            </button>
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="bg-slate-900 rounded-2xl p-4 text-white">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">System Status</p>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              All Systems Operational
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-20">
          <h2 className="text-xl font-bold text-slate-800 capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <Search className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              AR
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          {activeTab === 'dashboard' && <Dashboard vulnerabilities={vulnerabilities} />}
          
          {activeTab === 'graph' && (
            <div className="space-y-6">
              <div className="bg-indigo-600 rounded-2xl p-6 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold mb-1">Impact Analysis Tool</h3>
                  <p className="text-indigo-100 text-sm">Select a node in the graph to see how an update would ripple through your microservices.</p>
                </div>
                <GitBranch className="w-12 h-12 text-indigo-400 opacity-50" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3">
                  <ManagementForms services={services} onSuccess={fetchData} />
                  <DependencyGraph 
                    services={services} 
                    dependencies={dependencies} 
                    onNodeClick={handleNodeClick}
                    highlightedIds={impactedIds}
                  />
                </div>
                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                      Impact Details
                    </h4>
                    {selectedNode ? (
                      <div className="space-y-4">
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase">Selected</p>
                          <p className="text-sm font-bold text-slate-900">{selectedNode.name}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase">Impacted Nodes</p>
                          <p className="text-2xl font-bold text-red-600">{impactedIds.size}</p>
                        </div>
                        <div className="pt-4 border-t border-slate-100">
                          <p className="text-xs font-medium text-slate-500 uppercase mb-2">List of Impacted</p>
                          <div className="space-y-2">
                            {Array.from(impactedIds).map(id => {
                              const s = services.find(s => s.id === id);
                              return (
                                <div key={id} className="text-xs bg-slate-50 p-2 rounded border border-slate-100 text-slate-700">
                                  {s?.name}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic">Select a node to analyze impact.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reports' && <VulnerabilityList vulnerabilities={vulnerabilities} />}
        </div>
      </main>
    </div>
  );
}
