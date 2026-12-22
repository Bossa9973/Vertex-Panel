import{r as l,a as t,b as e,aV as s}from"./vendor-react-c2f7c7d6.js";import{n as a}from"./main-90e784bc.js";const n=a.div`
    ${{display:"flex",cursor:"pointer",alignItems:"center",justifyContent:"space-between",padding:"0.5rem",":hover":{backgroundColor:"var(--color-accent-2)"}}}

    & .select-item-label {
        ${{fontSize:"0.875rem",lineHeight:"1.25rem",fontWeight:"500",color:"var(--color-accent-5)"}}
    }

    &[data-selected] .select-item-label {
        ${{fontWeight:"500",color:"var(--color-foreground)"}}
    }

    & .select-item-description {
        ${{fontSize:"0.75rem",lineHeight:"1rem",color:"var(--color-accent-4)"}}
    }

    & .select-item-icon {
        ${{display:"none"}}
    }

    &[data-selected] .select-item-icon {
        ${{display:"block"}}
    }
`,f=l.forwardRef(({label:o,description:c,className:m,...r},i)=>t(n,{ref:i,...r,children:[t("div",{children:[e("p",{className:"select-item-label",children:o}),e("p",{className:"select-item-description",children:c})]}),e(s,{className:"h-4 w-4 text-foreground select-item-icon",title:"checked"})]}));export{f as D};
