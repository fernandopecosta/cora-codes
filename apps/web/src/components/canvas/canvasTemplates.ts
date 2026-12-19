import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import { mSource, msg } from "gt-react";

import type { MessageResolver } from "../../i18n/messages";
import {
  CORA_CANVAS_DEFAULT_BG,
  type CanvasElementSkeleton,
  type CanvasElements,
  type CanvasExcalidrawAPI,
} from "./canvasTypes";

export type CanvasTemplateId =
  | "marketing-campaign"
  | "landing-wireframe"
  | "software-architecture"
  | "blank";

interface CanvasTemplateDefinition {
  readonly id: CanvasTemplateId;
  readonly label: string;
  readonly description: string;
  readonly category: "marketing" | "software" | "general";
}

export const CANVAS_TEMPLATES: ReadonlyArray<CanvasTemplateDefinition> = [
  {
    id: "marketing-campaign",
    label: msg("Marketing Campaign"),
    description: msg("Goal, Persona, Message, Channels, Landing Page, and KPIs"),
    category: "marketing",
  },
  {
    id: "landing-wireframe",
    label: msg("Landing Page Wireframe"),
    description: msg("Desktop layout with Hero, Benefits, Social Proof, FAQ, and CTA"),
    category: "marketing",
  },
  {
    id: "software-architecture",
    label: msg("Software Architecture"),
    description: msg("Frontend/Web, API, Database, and External Integrations"),
    category: "software",
  },
  {
    id: "blank",
    label: msg("Blank Board"),
    description: msg("Start freely on an empty canvas"),
    category: "general",
  },
];

// Cora Ethereal brand strokes and soft warm fills so starter diagrams match the workspace palette.
const STROKE_GRAFITE = "#26211B";
const STROKE_AZUL = "#4D5E36";
const STROKE_CARVALHO = "#A86230";
const FILL_AREIA = "#F3ECE0";
const FILL_AZUL_SOFT = "#E5ECE0";
const FILL_CARVALHO_SOFT = "#F6E7D8";
const FILL_CREME = "#FFFDF9";

// System sans-serif guarantees accurate first-frame metrics without webfont clipping races.
const TEMPLATE_FONT_FAMILY = FONT_FAMILY.Helvetica;

function buildMarketingCampaignSkeleton(resolve: MessageResolver): CanvasElementSkeleton[] {
  return [
    {
      type: "text",
      id: "mc-title",
      x: 80,
      y: 36,
      text: resolve(msg("Marketing Campaign Plan")),
      fontSize: 24,
      fontFamily: TEMPLATE_FONT_FAMILY,
      autoResize: true,
      strokeColor: STROKE_AZUL,
    },
    {
      type: "rectangle",
      id: "mc-goal",
      x: 80,
      y: 112,
      width: 320,
      height: 164,
      backgroundColor: FILL_AZUL_SOFT,
      strokeColor: STROKE_AZUL,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("1. Goal\nMain objective, deadline,\nand expected outcome")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "mc-persona",
      x: 490,
      y: 112,
      width: 320,
      height: 164,
      backgroundColor: FILL_AREIA,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("2. Audience / Persona\nWho we want to reach,\npain points, and needs")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "mc-message",
      x: 900,
      y: 112,
      width: 320,
      height: 164,
      backgroundColor: FILL_CARVALHO_SOFT,
      strokeColor: STROKE_CARVALHO,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("3. Core Message\nValue proposition, hook,\nand tone of voice")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    // Serpentine row 2 (right to left) keeps every connector short and orthogonal with clear space.
    {
      type: "rectangle",
      id: "mc-channels",
      x: 900,
      y: 426,
      width: 320,
      height: 164,
      backgroundColor: FILL_AREIA,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("4. Channels\nInstagram, LinkedIn, Email,\nPaid Media, and Partners")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "mc-landing",
      x: 490,
      y: 426,
      width: 320,
      height: 164,
      backgroundColor: FILL_AZUL_SOFT,
      strokeColor: STROKE_AZUL,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("5. Landing Page\nHero, benefits, social\nproof, and lead form")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "mc-kpis",
      x: 80,
      y: 426,
      width: 320,
      height: 164,
      backgroundColor: FILL_CARVALHO_SOFT,
      strokeColor: STROKE_CARVALHO,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("6. KPIs\nCTR, conversion rate, CAC,\nand qualified lead target")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "arrow",
      id: "mc-a1",
      x: 404,
      y: 194,
      width: 82,
      height: 0,
      points: [
        [0, 0],
        [82, 0],
      ],
      strokeColor: STROKE_AZUL,
      start: { id: "mc-goal" },
      end: { id: "mc-persona" },
    },
    {
      type: "arrow",
      id: "mc-a2",
      x: 814,
      y: 194,
      width: 82,
      height: 0,
      points: [
        [0, 0],
        [82, 0],
      ],
      strokeColor: STROKE_AZUL,
      start: { id: "mc-persona" },
      end: { id: "mc-message" },
    },
    {
      type: "arrow",
      id: "mc-a3",
      x: 1060,
      y: 280,
      width: 0,
      height: 142,
      points: [
        [0, 0],
        [0, 142],
      ],
      strokeColor: STROKE_CARVALHO,
      start: { id: "mc-message" },
      end: { id: "mc-channels" },
      label: {
        text: resolve(msg("Distribution")),
        fontSize: 13,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "arrow",
      id: "mc-a4",
      x: 896,
      y: 508,
      width: -82,
      height: 0,
      points: [
        [0, 0],
        [-82, 0],
      ],
      strokeColor: STROKE_AZUL,
      start: { id: "mc-channels" },
      end: { id: "mc-landing" },
    },
    {
      type: "arrow",
      id: "mc-a5",
      x: 486,
      y: 508,
      width: -82,
      height: 0,
      points: [
        [0, 0],
        [-82, 0],
      ],
      strokeColor: STROKE_AZUL,
      start: { id: "mc-landing" },
      end: { id: "mc-kpis" },
    },
  ];
}

function buildLandingWireframeSkeleton(resolve: MessageResolver): CanvasElementSkeleton[] {
  // Excalidraw requires frame children to appear before the enclosing frame element.
  return [
    {
      type: "rectangle",
      id: "lp-nav",
      x: 100,
      y: 96,
      width: 840,
      height: 60,
      backgroundColor: FILL_AREIA,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(
          msg("Cora Logo   |   Benefits   •   How it works   •   FAQ   |   [ Get started ]"),
        ),
        fontSize: 14,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-hero",
      x: 100,
      y: 180,
      width: 840,
      height: 184,
      backgroundColor: FILL_AZUL_SOFT,
      strokeColor: STROKE_AZUL,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(
          msg(
            "HERO\nClear, direct main headline\nSubtitle explaining the value in one sentence\n[ Primary CTA ]   [ Watch demo ]",
          ),
        ),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-benefit-1",
      x: 100,
      y: 388,
      width: 264,
      height: 148,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("Benefit 1\nPractical gain\nfor the customer")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-benefit-2",
      x: 388,
      y: 388,
      width: 264,
      height: 148,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("Benefit 2\nWhat sets Cora\napart")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-benefit-3",
      x: 676,
      y: 388,
      width: 264,
      height: 148,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("Benefit 3\nMeasurable result\nwith zero friction")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-social-proof",
      x: 100,
      y: 560,
      width: 840,
      height: 112,
      backgroundColor: FILL_AREIA,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("SOCIAL PROOF\nReal testimonials • Customer metrics • Trust badges")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-faq",
      x: 100,
      y: 696,
      width: 500,
      height: 140,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("OFFER & FAQ\nKey questions, guarantee,\nand plan details")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "lp-cta",
      x: 624,
      y: 696,
      width: 316,
      height: 140,
      backgroundColor: FILL_CARVALHO_SOFT,
      strokeColor: STROKE_CARVALHO,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("FINAL CTA\nReady to get started?\n[ Create free account ]")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "frame",
      id: "lp-frame",
      x: 60,
      y: 56,
      width: 920,
      height: 820,
      name: resolve(msg("Desktop Wireframe - Landing Page")),
      children: [
        "lp-nav",
        "lp-hero",
        "lp-benefit-1",
        "lp-benefit-2",
        "lp-benefit-3",
        "lp-social-proof",
        "lp-faq",
        "lp-cta",
      ],
    },
  ];
}

function buildSoftwareArchitectureSkeleton(resolve: MessageResolver): CanvasElementSkeleton[] {
  return [
    {
      type: "text",
      id: "arch-title",
      x: 80,
      y: 36,
      text: resolve(msg("Software Architecture")),
      fontSize: 24,
      fontFamily: TEMPLATE_FONT_FAMILY,
      autoResize: true,
      strokeColor: STROKE_AZUL,
    },
    {
      type: "rectangle",
      id: "arch-frontend",
      x: 80,
      y: 132,
      width: 300,
      height: 164,
      backgroundColor: FILL_AZUL_SOFT,
      strokeColor: STROKE_AZUL,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("Frontend / Web\nReact UI, forms, state,\nand user flows")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "arch-api",
      x: 500,
      y: 132,
      width: 300,
      height: 164,
      backgroundColor: FILL_AREIA,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("API / Services\nBusiness logic, auth,\nand endpoints")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "arch-db",
      x: 940,
      y: 64,
      width: 300,
      height: 148,
      backgroundColor: FILL_CARVALHO_SOFT,
      strokeColor: STROKE_CARVALHO,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("Database\nCore entities, indexes,\nand persistence")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "arch-integrations",
      x: 940,
      y: 256,
      width: 300,
      height: 148,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_GRAFITE,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(msg("External Integrations\nWebhooks, email,\npayments, and APIs")),
        fontSize: 15,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "rectangle",
      id: "arch-notes",
      x: 80,
      y: 356,
      width: 720,
      height: 104,
      backgroundColor: FILL_CREME,
      strokeColor: STROKE_CARVALHO,
      fillStyle: "solid",
      roundness: { type: 3 },
      label: {
        text: resolve(
          msg("Requirements & Decisions\nPermissions, performance, observability, and edge cases"),
        ),
        fontSize: 14,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "arrow",
      id: "arch-a1",
      x: 384,
      y: 214,
      width: 112,
      height: 0,
      points: [
        [0, 0],
        [112, 0],
      ],
      strokeColor: STROKE_AZUL,
      start: { id: "arch-frontend" },
      end: { id: "arch-api" },
      label: {
        // oxlint-disable-next-line t3code/no-untranslated-copy -- protocol acronyms stay untranslated
        text: "HTTP / WS",
        fontSize: 13,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "arrow",
      id: "arch-a2",
      x: 804,
      y: 184,
      width: 132,
      height: -46,
      points: [
        [0, 0],
        [132, -46],
      ],
      strokeColor: STROKE_CARVALHO,
      start: { id: "arch-api" },
      end: { id: "arch-db" },
      label: {
        text: resolve(msg("Queries")),
        fontSize: 13,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
    {
      type: "arrow",
      id: "arch-a3",
      x: 804,
      y: 244,
      width: 132,
      height: 86,
      points: [
        [0, 0],
        [132, 86],
      ],
      strokeColor: STROKE_GRAFITE,
      start: { id: "arch-api" },
      end: { id: "arch-integrations" },
      label: {
        text: resolve(msg("Events")),
        fontSize: 13,
        fontFamily: TEMPLATE_FONT_FAMILY,
        strokeColor: STROKE_GRAFITE,
      },
    },
  ];
}

function buildTemplateElements(
  templateId: CanvasTemplateId,
  resolve: MessageResolver = mSource,
): CanvasElements {
  switch (templateId) {
    case "marketing-campaign":
      return convertToExcalidrawElements(buildMarketingCampaignSkeleton(resolve), {
        regenerateIds: true,
      });
    case "landing-wireframe":
      return convertToExcalidrawElements(buildLandingWireframeSkeleton(resolve), {
        regenerateIds: true,
      });
    case "software-architecture":
      return convertToExcalidrawElements(buildSoftwareArchitectureSkeleton(resolve), {
        regenerateIds: true,
      });
    case "blank":
      return [];
  }
}

export function applyCanvasTemplate(
  api: CanvasExcalidrawAPI,
  templateId: CanvasTemplateId,
  resolve: MessageResolver = mSource,
): CanvasElements {
  const elements = buildTemplateElements(templateId, resolve);
  api.updateScene({
    elements,
    appState: {
      viewBackgroundColor: CORA_CANVAS_DEFAULT_BG,
      selectedElementIds: {},
    },
  });
  if (elements.length > 0) {
    api.scrollToContent(elements, { fitToContent: true, animate: true });
  }
  return elements;
}
