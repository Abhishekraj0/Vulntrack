import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { Microservice, Dependency, GraphNode, GraphLink } from '../types';

interface Props {
  services: Microservice[];
  dependencies: Dependency[];
  onNodeClick?: (node: GraphNode) => void;
  highlightedIds?: Set<string>;
}

export const DependencyGraph: React.FC<Props> = ({ services, dependencies, onNodeClick, highlightedIds }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || services.length === 0) return;

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const nodes: GraphNode[] = services.map(s => ({ ...s }));
    const links: GraphLink[] = dependencies.map(d => ({
      source: d.source_id,
      target: d.target_id,
      type: d.type
    }));

    const simulation = d3.forceSimulation<GraphNode>(nodes)
      .force("link", d3.forceLink<GraphNode, GraphLink>(links).id(d => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2));

    const link = svg.append("g")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 2);

    const node = svg.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .call(d3.drag<SVGGElement, GraphNode>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended))
      .on("click", (event, d) => onNodeClick?.(d));

    node.append("circle")
      .attr("r", 12)
      .attr("fill", d => {
        if (highlightedIds?.has(d.id)) return "#ef4444";
        switch (d.type) {
          case 'database': return "#3b82f6";
          case 'package': return "#10b981";
          default: return "#6366f1";
        }
      })
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);

    node.append("text")
      .text(d => d.name)
      .attr("x", 15)
      .attr("y", 5)
      .style("font-size", "12px")
      .style("font-family", "sans-serif")
      .style("fill", "#374151");

    simulation.on("tick", () => {
      link
        .attr("x1", d => (d.source as any).x!)
        .attr("y1", d => (d.source as any).y!)
        .attr("x2", d => (d.target as any).x!)
        .attr("y2", d => (d.target as any).y!);

      node
        .attr("transform", d => `translate(${(d as any).x},${(d as any).y})`);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => simulation.stop();
  }, [services, dependencies, highlightedIds]);

  return (
    <div className="w-full h-[600px] bg-white rounded-xl border border-slate-200 overflow-hidden relative">
      <div className="absolute top-4 left-4 flex flex-col gap-2 bg-white/80 backdrop-blur p-3 rounded-lg border border-slate-100 text-xs shadow-sm z-10">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#6366f1]" /> <span>Microservice</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#3b82f6]" /> <span>Database</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#10b981]" /> <span>Package</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#ef4444]" /> <span>Impacted</span>
        </div>
      </div>
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};
