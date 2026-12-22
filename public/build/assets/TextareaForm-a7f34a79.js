import{r as l,D as a,dC as t}from"./vendor-react-cdc2cc94.js";import{U as n}from"./main-1af932aa.js";import{E as d}from"./TextInput-60a4774d.js";import{T as s}from"./Textarea-a7efc587.js";const i=n(s)`
    .mantine-Textarea-label {
        ${{marginBottom:"0.25rem",fontSize:"0.75rem",lineHeight:"1rem",fontWeight:"500",color:"var(--color-accent-5)"}}
    }

    .mantine-Textarea-input {
        ${{backgroundColor:"var(--color-background)",":disabled":{backgroundColor:"var(--color-accent-1)",color:"var(--color-accent-5)"},":disabled::placeholder":{color:"var(--color-accent-3)"}}}
        ${({error:r})=>r?{borderColor:"var(--color-error)",color:"var(--color-error)","::placeholder":{color:"var(--color-error-lighter)"}}:{borderColor:"var(--color-accent-2)","::placeholder":{color:"var(--color-accent-4)"},":focus":{borderColor:"var(--color-accent-5)"}}}
    }
`,m=l.forwardRef(({error:r,...o},e)=>a(i,{ref:e,error:r?a(d,{children:r}):void 0,...o})),x=({control:r,...o})=>{const{field:e,fieldState:{error:c}}=t({name:o.name,control:r});return a(m,{...e,...o,error:c?.message})};export{x as T};
