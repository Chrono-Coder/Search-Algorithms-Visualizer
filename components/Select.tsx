import { Listbox, ListboxButton, ListboxOptions, ListboxOption } from '@headlessui/react'
import { CheckIcon, ChevronUpDownIcon } from '@heroicons/react/20/solid'

export interface SelectOption {
	id: string
	name: string
	desc?: string
}

interface SelectProps {
	options: SelectOption[]
	value: string
	onChange: (id: string) => void
	disabled?: boolean
	testid?: string
}

// Generic styled dropdown over options [{ id, name, desc? }] (Headless UI v2).
export default function Select({ options, value, onChange, disabled, testid }: SelectProps) {
	const selected = options.find((o) => o.id === value) || options[0]
	return (
		<Listbox value={value} onChange={onChange} disabled={disabled}>
			<div className="relative">
				<ListboxButton
					data-testid={testid}
					className="relative w-full cursor-pointer rounded-lg bg-panel-2 py-2 pl-3 pr-9 text-left text-sm text-fg ring-1 ring-inset ring-white/10 transition hover:brightness-110 focus:outline-none data-[focus]:ring-2 data-[focus]:ring-accent disabled:opacity-50"
				>
					<span className="block truncate font-medium">{selected.name}</span>
					<span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
						<ChevronUpDownIcon className="h-5 w-5 text-muted" aria-hidden="true" />
					</span>
				</ListboxButton>
				<ListboxOptions
					transition
					className="absolute z-50 mt-1 max-h-72 w-full origin-top overflow-auto rounded-lg bg-panel-2 py-1 text-sm shadow-xl ring-1 ring-black/40 transition duration-100 ease-out focus:outline-none data-[closed]:scale-95 data-[closed]:opacity-0"
				>
					{options.map((opt) => (
						<ListboxOption
							key={opt.id}
							value={opt.id}
							data-testid={testid ? `${testid}-${opt.id}` : undefined}
							className="group relative cursor-pointer select-none py-2 pl-9 pr-3 text-fg data-[focus]:bg-accent data-[focus]:text-white"
						>
							<span className="block truncate font-normal group-data-[selected]:font-semibold">{opt.name}</span>
							{opt.desc && <span className="mt-0.5 block truncate text-xs text-muted group-data-[focus]:text-white/80">{opt.desc}</span>}
							<span className="absolute inset-y-0 left-0 hidden items-center pl-2 text-accent group-data-[selected]:flex group-data-[focus]:text-white">
								<CheckIcon className="h-5 w-5" aria-hidden="true" />
							</span>
						</ListboxOption>
					))}
				</ListboxOptions>
			</div>
		</Listbox>
	)
}
