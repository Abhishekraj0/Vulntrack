import * as d3 from 'd3';

export interface Microservice {
  id: string;
  name: string;
  language: string;
  type: 'service' | 'database' | 'package';
}

export interface Vulnerability {
  id: string;
  microservice_id: string;
  microservice_name?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  status: 'open' | 'fixed' | 'ignored';
  detected_at: string;
}

export interface Dependency {
  id: string;
  source_id: string;
  target_id: string;
  type: string;
}

export interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: string;
}

export interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  type: string;
}
