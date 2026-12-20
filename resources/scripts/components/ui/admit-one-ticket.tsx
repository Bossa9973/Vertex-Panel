'use client';

export {
    AdmitOneTicket,
    Dithering,
    ImageDithering,
    TICKET_GEOMETRY,
    TICKET_GRADIENT,
    TICKET_LAYOUT,
    TICKET_STYLE,
    TICKET_TEXTURE,
    TicketCard,
    TiltCard,
    playShutterSound,
    remixGradient,
    remixTexture,
    remixTicketStyle,
    ticketClipPath,
    default,
} from './admit-one-ticket-impl';

export type {
    AdmitOneTicketProps,
    DitheringShaderProps,
    TicketCardProps,
    TicketGeometry,
    TicketGradient,
    TicketLayout,
    TicketStyle,
    TicketTexture,
    TiltConfig,
} from './admit-one-ticket-impl';
