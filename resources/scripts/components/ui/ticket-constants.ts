import type { TicketGeometry, TicketGradient, TicketLayout, TicketTexture } from './admit-one-ticket-impl'

const REF = 741

export const TICKET_GEOMETRY: TicketGeometry = {
    aspect: 741 / 425,
    cornerRadius: 25 / REF,
    notchRadius: 21 / REF,
    perforation: 562 / REF,
}

export const TICKET_LAYOUT: TicketLayout = {
    padding: 57 / REF,
    labelTop: 58 / REF,
    labelSize: 19.72 / REF,
    labelLead: 28 / REF,
    labelTracking: 0.016,
    nameTop: 185 / REF,
    nameSize: 64.79 / REF,
    nameLead: 65 / REF,
    nameTracking: -0.01,
    footerTop: 348 / REF,
    footerSize: 19.72 / REF,
    footerTracking: 0.016,
    stubSize: 67.61 / REF,
    stubTracking: 0,
    stubOpacity: 0.88,
    watermarkSize: 144 / REF,
    watermarkOpacity: 0.6,
    watermarkColor: '#ffdcbe',
    inkColor: '#5a3520',
}

export const TICKET_TEXTURE: TicketTexture = {
    engine: 'generative',
    colorBack: '#ef671c',
    colorFront: '#ffc691',
    colorHighlight: '#fe9046',
    shape: 'warp',
    type: 'random',
    size: 0.5,
    colorSteps: 4,
    originalColors: true,
    scale: 1,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
    speed: 0.4,
}

export const TICKET_GRADIENT: TicketGradient = {
    centreX: 0.62,
    centreY: 0.3,
    radius: 0.58,
    midStop: 0.45,
    colorLight: '#ffc691',
    colorMid: '#fe9046',
    colorDark: '#ef671c',
}
