'use client'

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface Item {
	label: string,
	value: string
}

interface SelectFilterProps {
	items: readonly (Item | string)[],
	value?: string,
  placeholder?: string,
	param: string,
	updateQuery: (key: string, value: string) => void
}

export function SelectFilter({ items, value, placeholder = 'UF', param, updateQuery }: SelectFilterProps) {
	const formattedItems: Item[] = items.map((item) =>
    typeof item === 'string' ? { label: item, value: item } : item
  );

	return (
		<div>
			<Select items={formattedItems} value={value} onValueChange={(updateValue) => updateQuery(param, String(updateValue))}>
				<SelectTrigger className="w-45">
					<SelectValue placeholder={placeholder}/>
				</SelectTrigger>
				<SelectContent>
					<SelectGroup>
						{formattedItems.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectGroup>
				</SelectContent>
			</Select>
		</div>
	);
}


