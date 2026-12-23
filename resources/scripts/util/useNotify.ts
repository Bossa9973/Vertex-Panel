import { NotificationProps, showNotification } from '@mantine/notifications'
import { resolveChristmasSeason } from '@/components/rewards/useSeasonalTheme'

const useNotify = () => {
    return (props: Omit<NotificationProps, 'style'>) => {
        const isError = props.color === 'red'
        const isSuccess = props.color === 'green' || props.color === 'emerald'
        const successColor = resolveChristmasSeason() ? '#1F6B4E' : '#10B981'
        const leftAccent = isError ? '#EF4444' : isSuccess ? successColor : 'rgba(255, 255, 255, 0.10)'

        return showNotification({
            ...props,
            styles: {
                root: {
                    transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    background: 'rgba(10, 12, 20, 0.72)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.10)',
                    borderLeft: `3px solid ${leftAccent}`,
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px -8px rgba(0, 0, 0, 0.6)',
                    fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, sans-serif',
                    '&::before': { display: 'none' },
                },
                title: {
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'rgba(255, 255, 255, 0.94)',
                },
                description: {
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'rgba(255, 255, 255, 0.64)',
                },
            },
        })
    }
}

export default useNotify