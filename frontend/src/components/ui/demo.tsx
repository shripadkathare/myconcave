import type {ComponentProps} from "react"
import OnboardingBlock from "@/components/ui/onboarding-6"

export default function Demo(props:ComponentProps<typeof OnboardingBlock>){
 return <OnboardingBlock {...props}/>
}
