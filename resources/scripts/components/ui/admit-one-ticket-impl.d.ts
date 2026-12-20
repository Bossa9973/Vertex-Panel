import type * as React from 'react';

export interface TicketGeometry {
    aspect: number;
    cornerRadius: number;
    notchRadius: number;
    perforation: number;
}

export interface TicketLayout {
    padding: number;
    labelTop: number;
    labelSize: number;
    labelLead: number;
    labelTracking: number;
    nameTop: number;
    nameSize: number;
    nameLead: number;
    nameTracking: number;
    footerTop: number;
    footerSize: number;
    footerTracking: number;
    stubSize: number;
    stubTracking: number;
    stubOpacity: number;
    watermarkSize: number;
    watermarkOpacity: number;
    watermarkColor: string;
    inkColor: string;
}

export interface TicketTexture {
    engine: 'generative' | 'image';
    colorBack: string;
    colorFront: string;
    colorHighlight: string;
    shape: 'simplex' | 'warp' | 'dots' | 'wave' | 'ripple' | 'swirl' | 'sphere';
    type: 'random' | '2x2' | '4x4' | '8x8';
    size: number;
    colorSteps: number;
    originalColors: boolean;
    scale: number;
    rotation: number;
    offsetX: number;
    offsetY: number;
    speed: number;
}

export interface TicketGradient {
    centreX: number;
    centreY: number;
    radius: number;
    midStop: number;
    colorLight: string;
    colorMid: string;
    colorDark: string;
}

export interface TicketStyle {
    texture: TicketTexture;
    gradient: TicketGradient;
}

export interface TiltConfig {
    maxTilt?: number;
    scale?: number;
    glare?: number;
    className?: string;
}

export interface TicketCardProps {
    name: string;
    presenter: string;
    event: string;
    venue: string;
    dates: string;
    stubText: string;
    watermark: string;
    width?: number;
    geometry?: TicketGeometry;
    layout?: TicketLayout;
    texture?: TicketTexture;
    gradient?: TicketGradient;
    className?: string;
}

export interface AdmitOneTicketProps extends TicketCardProps {
    tilt?: false | TiltConfig;
}

export interface DitheringShaderProps extends React.HTMLAttributes<HTMLDivElement> {
    speed?: number;
    frame?: number;
    colorBack?: string;
    colorFront?: string;
    shape?: TicketTexture['shape'];
    type?: TicketTexture['type'];
    pxSize?: number;
    size?: number;
    fit?: 'none' | 'contain' | 'cover';
    scale?: number;
    rotation?: number;
    originX?: number;
    originY?: number;
    offsetX?: number;
    offsetY?: number;
    worldWidth?: number;
    worldHeight?: number;
}

export declare const Dithering: React.MemoExoticComponent<React.ComponentType<DitheringShaderProps>>;
export declare const ImageDithering: React.MemoExoticComponent<React.ComponentType<Record<string, any>>>;
export declare const TICKET_GEOMETRY: TicketGeometry;
export declare const TICKET_LAYOUT: TicketLayout;
export declare const TICKET_TEXTURE: TicketTexture;
export declare const TICKET_GRADIENT: TicketGradient;
export declare const TICKET_STYLE: TicketStyle;

export declare function ticketClipPath(width: number, height: number, geometry?: TicketGeometry): string;
export declare function TicketCard(props: TicketCardProps): React.ReactElement;
export declare function TiltCard(
    props: TiltConfig & { children: React.ReactNode; clipPath?: string }
): React.ReactElement;
export declare function AdmitOneTicket(props: AdmitOneTicketProps): React.ReactElement;
export declare function remixTexture(prev: TicketTexture, rnd?: () => number): TicketTexture;
export declare function remixGradient(prev: TicketGradient, rnd?: () => number): TicketGradient;
export declare function remixTicketStyle(prev: TicketStyle): TicketStyle;
export declare function playShutterSound(opts?: { volume?: number; gap?: number }): void;

export default AdmitOneTicket;
