'use client'

import { Input } from "./ui/input";

interface SelectFilterProps {
	value?: string,
  placeholder?: string,
	param: string,
	updateQuery: (key: string, value: string) => void
}

export function InputFilter({ value, placeholder = 'Setor', param, updateQuery }: SelectFilterProps) {

	return (
		<div>
			<Input placeholder={placeholder} defaultValue={value} onChange={(e) => updateQuery(param, String(e.target.value))} />
		</div>
	);
}


