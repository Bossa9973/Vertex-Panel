import { useStoreState } from '@/state'
import { MantineProvider, createEmotionCache } from '@mantine/core'
import { NotificationsProvider } from '@mantine/notifications'
import { ReactNode, useEffect } from 'react'

const emotionCache = createEmotionCache({
    key: 'mantine',
    prepend: false,
})

interface Props {
    children: ReactNode
}

const ThemeProvider = ({ children }: Props) => {
    useEffect(() => {
        // Enforce dark mode permanently across document and local storage
        document.documentElement.classList.add('dark')
        document.documentElement.classList.remove('light')
        try {
            localStorage.setItem('theme', 'dark')
        } catch (_) {}
    }, [])

    return (
        <MantineProvider
            emotionCache={emotionCache}
            theme={{
                colorScheme: 'dark',
                fontFamily: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";`,
            }}
        >
            <NotificationsProvider position='top-right' zIndex={99999} autoClose={4000}>
                {children}
            </NotificationsProvider>
        </MantineProvider>
    )
}

export default ThemeProvider
