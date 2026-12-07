'use client'

import { useEffect, useRef, useState } from "react";
import { CadeiaData } from "./view-cadeia";
import { sankey, sankeyLinkHorizontal } from "d3-sankey";

const MARGIN_Y = 25;
const MARGIN_X = 240;
const LABEL_PADDING = 6;

type ColumnRole = "supplier" | "center" | "buyer";

interface NodeData {
  id: string;
  name: string;
  role: ColumnRole;
}

interface LinkData {
  source: string;
  target: string;
  value: number;
}

interface SankeyData {
  nodes: NodeData[];
  links: LinkData[];
}

function translateToSankeyFormat(data: CadeiaData): SankeyData {
  const focalId = data.empresa?.setorId ?? "";
  const nameById = new Map<string, string>();

  for (const no of data.nos) {
    if (!nameById.has(no.setorId)) {
      nameById.set(no.setorId, no.nome);
    }
  }

  const focalName = nameById.get(focalId) ?? (focalId || "Setor");

  const supplierIds = new Set<string>();
  const buyerIds = new Set<string>();

  for (const aresta of data.arestas) {
    if (aresta.destino === focalId && aresta.origem !== focalId) {
      supplierIds.add(aresta.origem);
    }
    if (aresta.origem === focalId && aresta.destino !== focalId) {
      buyerIds.add(aresta.destino);
    }
  }

  // Sectors that both supply to and buy from focalId get split so edges stay acyclic
  const bidirectionalIds = new Set<string>();
  for (const id of supplierIds) {
    if (buyerIds.has(id)) {
      bidirectionalIds.add(id);
    }
  }

  const nodes: NodeData[] = [];
  const addedIds = new Set<string>();

  const addNode = (id: string, name: string, role: ColumnRole) => {
    if (!addedIds.has(id)) {
      addedIds.add(id);
      nodes.push({ id, name, role });
    }
  };

  for (const id of supplierIds) {
    if (bidirectionalIds.has(id)) {
      addNode(`${id}__fornecedor`, nameById.get(id) ?? id, "supplier");
    } else {
      addNode(id, nameById.get(id) ?? id, "supplier");
    }
  }

  if (focalId) {
    addNode(focalId, focalName, "center");
  }

  for (const id of buyerIds) {
    if (bidirectionalIds.has(id)) {
      addNode(`${id}__comprador`, nameById.get(id) ?? id, "buyer");
    } else {
      addNode(id, nameById.get(id) ?? id, "buyer");
    }
  }

  // Include any remaining nodes/edges without creating cycles
  for (const [id, name] of nameById.entries()) {
    if (id !== focalId && !supplierIds.has(id) && !buyerIds.has(id)) {
      addNode(id, name, "supplier");
    }
  }

  const links: LinkData[] = [];

  for (const aresta of data.arestas) {
    if (aresta.origem === aresta.destino) continue;

    let source = aresta.origem;
    let target = aresta.destino;

    if (aresta.destino === focalId && bidirectionalIds.has(aresta.origem)) {
      source = `${aresta.origem}__fornecedor`;
    } else if (
      aresta.origem === focalId &&
      bidirectionalIds.has(aresta.destino)
    ) {
      target = `${aresta.destino}__comprador`;
    } else if (aresta.origem !== focalId && aresta.destino !== focalId) {
      // Skip non-focal edges if they could form a cycle across columns
      const sourceIsBuyer =
        buyerIds.has(aresta.origem) && !supplierIds.has(aresta.origem);
      const targetIsSupplier =
        supplierIds.has(aresta.destino) && !buyerIds.has(aresta.destino);
      if (sourceIsBuyer || targetIsSupplier) continue;
    }

    addNode(source, nameById.get(aresta.origem) ?? aresta.origem, "supplier");
    addNode(target, nameById.get(aresta.destino) ?? aresta.destino, "buyer");

    links.push({
      source,
      target,
      value: aresta.intensidade,
    });
  }

  return { nodes, links };
}

function getLinkColor(index: number, total: number): string {
  const hue = Math.round((index * 360) / Math.max(1, total));
  return `hsl(${hue}, 65%, 45%)`;
}

interface SankeyChartProps {
  propWidth?: number;
  propHeight?: number;
  cadeiaData: CadeiaData;
  showInfo: (sourceKey: string, targetKey: string) => (void);
}

// reference: https://www.react-graph-gallery.com/sankey-diagram

export function SankeyChart({ propWidth, propHeight, cadeiaData, showInfo }: SankeyChartProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
  const [measuredSize, setMeasuredSize] = useState({
    width: 800,
    height: 480,
  });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: nextW, height: nextH } = entry.contentRect;
        const nextWidth = Math.floor(nextW);
        const nextHeight = Math.floor(nextH);

        if (nextWidth > 0 && nextHeight > 0) {
          setMeasuredSize((prev) =>
            prev.width === nextWidth && prev.height === nextHeight
              ? prev
              : { width: nextWidth, height: nextHeight }
          );
        }
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const width = propWidth ?? measuredSize.width;
  const height = propHeight ?? measuredSize.height;

	const [hoveredLinkIndex, setHoveredLinkIndex] = useState<number | null>(null);
	
  const sankeyData = translateToSankeyFormat(cadeiaData);
  const nodeWidth = 26;

  const sankeyGenerator = sankey<NodeData, LinkData>()
    .nodeWidth(nodeWidth)
    .nodePadding(29)
    .extent([
      [MARGIN_X, MARGIN_Y],
      [width - MARGIN_X, height - MARGIN_Y],
    ])
    .nodeId((node) => node.id);

  const graph = sankeyGenerator({
    nodes: sankeyData.nodes.map((node) => ({ ...node })),
    links: sankeyData.links.map((link) => ({ ...link })),
  });

  // Snap columns to Left (suppliers), Center (main setor), and Right (buyers)
  const leftX0 = MARGIN_X;
  const centerX0 = (width - nodeWidth) / 2;
  const rightX0 = width - MARGIN_X - nodeWidth;

  for (const node of graph.nodes) {
    if (node.role === "supplier") {
      node.x0 = leftX0;
      node.x1 = leftX0 + nodeWidth;
    } else if (node.role === "center") {
      node.x0 = centerX0;
      node.x1 = centerX0 + nodeWidth;
    } else {
      node.x0 = rightX0;
      node.x1 = rightX0 + nodeWidth;
    }
  }

  // Recompute link coordinates after snapping node X positions
  sankeyGenerator.update(graph);

  const linkGenerator = sankeyLinkHorizontal<NodeData, LinkData>();
  const nameMap = new Map(sankeyData.nodes.map((node) => [node.id, node.name]));

  const allNodes = graph.nodes.map((node) => {
    const x0 = node.x0 ?? 0;
    const x1 = node.x1 ?? x0 + nodeWidth;
    const y0 = node.y0 ?? 0;
    const y1 = node.y1 ?? 0;
    const isCenter = node.role === "center";
    const displayId = node.id.replace(/__(sup|buy)$/, "");

    const labelOnLeft = node.role === "supplier";
    const labelX = labelOnLeft ? x0 - LABEL_PADDING : x1 + LABEL_PADDING;

    return (
      <g key={node.id}>
        <rect
          height={Math.max(0, y1 - y0)}
          width={Math.max(0, x1 - x0)}
          x={x0}
          y={y0}
          stroke="#1e3a8a"
          fill={isCenter ? "#1d4ed8" : "#2563eb"}
          fillOpacity={isCenter ? 0.95 : 0.82}
          rx={0.9}
        >
          <title>{`${node.name} (${displayId})`}</title>
        </rect>
        <text
          x={labelX}
          y={(y0 + y1) / 2}
          dy="0.35em"
          textAnchor={labelOnLeft ? "end" : "start"}
          fontSize={12}
          fontWeight={isCenter ? 600 : 400}
          fill="currentColor"
        >
          {`${node.name} (${displayId})`}
        </text>
      </g>
    );
  });

  const allLinks = graph.links.map((link, i) => {
    const path = linkGenerator(link) ?? undefined;
    const color = getLinkColor(i, graph.links.length);
    const isHovered = hoveredLinkIndex === i;
    const hasHover = hoveredLinkIndex !== null;
    const baseWidth = Math.max(1, link.width ?? 1);

    const sourceKey =
      typeof link.source === "string"
        ? link.source
        : (link.source as NodeData).id;
    const targetKey =
      typeof link.target === "string"
        ? link.target
        : (link.target as NodeData).id;
    const sourceLabel = nameMap.get(sourceKey) ?? sourceKey;
    const targetLabel = nameMap.get(targetKey) ?? targetKey;

    return (
      <path
        key={i}
        d={path}
        stroke={color}
        fill="none"
        strokeOpacity={isHovered ? 0.85 : hasHover ? 0.14 : 0.35}
        strokeWidth={isHovered ? baseWidth + 3 : baseWidth}
        style={{ cursor: "pointer", transition: "stroke-opacity 120ms ease, stroke-width 120ms ease" }}
        onMouseEnter={() => setHoveredLinkIndex(i)}
        onMouseLeave={() => setHoveredLinkIndex(null)}
        onClick={() => showInfo(sourceKey, targetKey)}
      >
        <title>{`${sourceLabel} -> ${targetLabel}: ${link.value}`}</title>
      </path>
    );
  });

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: propHeight ?? "480px",
        minHeight: "320px",
      }}
    >
      <svg width={width} height={height} style={{ display: "block" }}>
        {allLinks}
        {allNodes}
      </svg>
    </div>
  );
}