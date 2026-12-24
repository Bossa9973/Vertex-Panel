import styled from '@emotion/styled'
import { ComponentProps, ElementType } from 'react'
import tw from 'twin.macro'

import LoadingDots from '@/components/elements/LoadingDots'

export type ButtonSize = 'sm' | 'md' | 'lg'
export type ButtonShape = 'square'
export type ButtonVariant =
    | 'outline'
    | 'filled'
    | 'primary'
    | 'secondary'
    | 'festive'
    | 'festive-secondary'
    | 'discord'
export type ButtonColor = 'success' | 'danger' | 'accent'

export interface ButtonProps extends ComponentProps<'button'> {
    variant?: ButtonVariant
    color?: ButtonColor
    size?: ButtonSize
    loading?: boolean
    shape?: ButtonShape
    as?: ElementType<any>
    href?: string
    target?: string
    rel?: string
}

const isSiteActionVariant = (variant?: ButtonVariant): boolean =>
    variant === 'primary' ||
    variant === 'secondary' ||
    variant === 'festive' ||
    variant === 'festive-secondary' ||
    variant === 'discord'

const getBorderStyles = (variant: ButtonVariant, color: ButtonColor) => {
    if (variant === 'filled') {
        switch (color) {
            case 'success':
                return tw`border-success`
            case 'danger':
                return tw`border-error`
            default:
                return tw`border-foreground`
        }
    }

    switch (color) {
        case 'success':
            return tw`border-success`
        case 'danger':
            return tw`border-error`
        default:
            return tw`border-accent-200 sm:hover:border-foreground active:border-accent-200 sm:active:border-foreground `
    }
}

const getBackgroundStyles = (variant: ButtonVariant, color: ButtonColor) => {
    if (variant === 'filled') {
        switch (color) {
            case 'success':
                return tw`text-white sm:hover:text-success active:text-success bg-success sm:hover:bg-background active:bg-success-lighter sm:active:bg-success-lighter`
            case 'danger':
                return tw`text-white sm:hover:text-error active:text-error bg-error sm:hover:bg-background active:bg-error-lighter sm:active:bg-error-lighter`
            default:
                return tw`text-background sm:hover:text-foreground active:text-foreground bg-foreground sm:hover:bg-background active:bg-accent-200 sm:active:bg-accent-200`
        }
    }

    switch (color) {
        case 'success':
            return tw`text-success bg-background active:bg-success-lighter sm:active:bg-success-lighter`
        case 'danger':
            return tw`text-error bg-background active:bg-error-lighter sm:active:bg-error-lighter`
        default:
            return tw`text-accent-500 sm:hover:text-foreground active:text-foreground active:bg-accent-200 sm:active:bg-accent-200 bg-background`
    }
}

const getSizes = ({ size, shape }: ButtonProps) => {
    if (shape === 'square') {
        switch (size) {
            case 'sm':
                return tw`w-8 h-8 min-w-[5rem]`
            default:
                return tw`w-9 h-9`
        }
    }

    switch (size) {
        case 'sm':
            return tw`px-3 h-8 min-w-[5rem]`
        default:
            return tw`px-5 h-9`
    }
}

const getSiteActionSizes = (size?: ButtonSize) => {
    switch (size) {
        case 'sm':
            return 'height: 32px; padding: 0 14px; font-size: 12px;'
        case 'lg':
            return 'height: 44px; padding: 0 24px; font-size: 14px;'
        default:
            return 'height: 38px; padding: 0 20px; font-size: 12px;'
    }
}

const getSiteActionVariantStyles = (variant?: ButtonVariant) => {
    switch (variant) {
        case 'festive':
            return `
                background: linear-gradient(180deg, #C2334D, #8F1D35);
                color: #FFFFFF;
                border: 1px solid rgba(235, 203, 111, 0.55);
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 18px -6px rgba(143, 29, 53, 0.7);
                &:hover:not(:disabled) {
                    filter: brightness(1.08);
                }
            `
        case 'festive-secondary':
            return `
                background: rgba(255, 255, 255, 0.06);
                color: #FFFFFF;
                border: 1px solid rgba(235, 203, 111, 0.35);
                &:hover:not(:disabled) {
                    background: rgba(255, 255, 255, 0.10);
                    filter: brightness(1.08);
                }
            `
        case 'discord':
            return `
                background: #5865F2;
                color: #FFFFFF;
                border: 1px solid rgba(88, 101, 242, 0.85);
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 6px 18px -8px rgba(88, 101, 242, 0.65);
                &:hover:not(:disabled) {
                    filter: brightness(1.08);
                }
            `
        case 'secondary':
            return `
                background: rgba(255, 255, 255, 0.06);
                color: #FFFFFF;
                border: 1px solid rgba(255, 255, 255, 0.12);
                &:hover:not(:disabled) {
                    background: rgba(255, 255, 255, 0.10);
                }
            `
        case 'primary':
        default:
            return `
                background: linear-gradient(to top, #3b82f6, #2563eb);
                color: #FFFFFF;
                border: 1px solid #3b82f6;
                box-shadow: 0 10px 15px -3px rgba(30, 64, 175, 0.7), 0 4px 6px -4px rgba(30, 64, 175, 0.7);
                &:hover:not(:disabled) {
                    filter: brightness(1.06);
                }
            `
    }
}

const StyledButton = styled.button<ButtonProps>`
    ${tw`border text-sm transition-colors rounded font-medium disabled:!text-accent-400 disabled:!bg-accent-100 disabled:!border-accent-200 disabled:cursor-not-allowed disabled:!bg-accent-100 disabled:!border-accent-200 disabled:!text-accent-400`}

    ${props => getSizes(props)}

  ${({ variant = 'outline', color = 'accent' }) =>
        getBorderStyles(variant, color)}

  ${({ variant = 'outline', color = 'accent' }) =>
        getBackgroundStyles(variant, color)}
`

const StyledSiteButton = styled.button<ButtonProps>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 12px;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    text-decoration: none;
    transition: filter 150ms ease, background-color 150ms ease, border-color 150ms ease, transform 120ms ease, opacity 150ms ease;

    ${props => getSiteActionSizes(props.size)}
    ${props => getSiteActionVariantStyles(props.variant)}

    &:active:not(:disabled) {
        transform: scale(0.95);
    }

    &:focus {
        outline: none;
    }

    &:focus-visible {
        box-shadow: 0 0 0 2px #000000, 0 0 0 4px #3b82f6;
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
    }
`

const Button = ({ loading, disabled, ...props }: ButtonProps) => {
    if (isSiteActionVariant(props.variant)) {
        return (
            <StyledSiteButton disabled={loading || disabled} {...props}>
                {loading ? (
                    <span className='inline-flex items-center justify-center'>
                        <LoadingDots size={5} />
                    </span>
                ) : (
                    props.children
                )}
            </StyledSiteButton>
        )
    }

    return (
        <StyledButton disabled={loading || disabled} {...props}>
            {loading ? (
                <div className='w-full h-full grid place-items-center'>
                    <LoadingDots size={5} />
                </div>
            ) : null}
            <span className={loading ? 'invisible' : undefined}>
                {props.children}
            </span>
        </StyledButton>
    )
}

export default Button
