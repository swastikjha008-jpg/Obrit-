"use client";

import { Command } from "cmdk";
import { Dialog } from "radix-ui";
import { ArrowUpRight, Search, X } from "lucide-react";
import { useState } from "react";
import { addressNetwork, liveAddress, liveWallet } from "@/lib/blockchain/live";
import { networks, shortAddress, type Network, type Wallet } from "@/lib/blockchain/types";

export function WalletSearch({ open, onOpenChange, wallets, onSelect, liveNetworks }: {
  open: boolean;
  onOpenChange(open: boolean): void;
  wallets: readonly Wallet[];
  onSelect(wallet: Wallet): void;
  liveNetworks: readonly Network[];
}) {
  const [query, setQuery] = useState("");
  const live = liveNetworks.length > 0;
  const input = query.trim();
  const chain = addressNetwork(input);
  const entered = chain && liveNetworks.includes(chain) && !wallets.some((wallet) =>
    wallet.network === chain && wallet.address === liveAddress(chain, input))
    ? liveWallet(chain, input)
    : undefined;

  function changeOpen(next: boolean) {
    if (!next) setQuery("");
    onOpenChange(next);
  }

  function choose(wallet: Wallet) {
    onSelect(wallet);
    changeOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="wallet-dialog">
          <Dialog.Title className="sr-only">Find a wallet</Dialog.Title>
          <Dialog.Description className="sr-only">{live
            ? "Search observed wallets or paste a Solana or Ethereum address."
            : "Search by address or name across both demo networks."}</Dialog.Description>
          <Command label="Wallet address or name" filter={(value, query, keywords) => {
            const search = query.trim();
            if (!search) return 1;
            const address = value.startsWith("0x") ? value.toLowerCase().includes(search.toLowerCase()) : value.includes(search);
            return address || keywords?.some((keyword) => keyword.toLowerCase().includes(search.toLowerCase())) ? 1 : 0;
          }}>
            <div className="command-input">
              <Search size={17} /><Command.Input value={query} onValueChange={setQuery}
                placeholder={live ? "Search or paste a wallet address…" : "Search wallet address or name…"} aria-label="Wallet address or name" />
              <Dialog.Close aria-label="Close wallet search"><X size={17} /></Dialog.Close>
            </div>
            <Command.List>
              <Command.Empty>{!live ? "No matching address in the demo dataset."
                : chain && !liveNetworks.includes(chain) ? `${networks[chain].label} has no configured provider.`
                : "No matching address. Paste a complete wallet address to look it up."}</Command.Empty>
              {entered && <Command.Group heading="Wallet lookup">
                <Command.Item value={entered.address} onSelect={() => choose(entered)}>
                  <span className={`chain-dot ${entered.network}`} /><span>Look up {networks[entered.network].label} address</span>
                  <code>{shortAddress(entered.address, 6, 4)}</code><ArrowUpRight size={13} />
                </Command.Item>
              </Command.Group>}
              <Command.Group heading={live ? "Observed addresses" : "Demo addresses"}>
                {wallets.map((wallet) => (
                  <Command.Item key={wallet.network + ":" + wallet.address} value={wallet.address} keywords={[wallet.name, networks[wallet.network].label]}
                    onSelect={() => choose(wallet)}>
                    <span className={`chain-dot ${wallet.network}`} /><span>{wallet.name}</span>
                    {!live && <code>{shortAddress(wallet.address, 9, 5)}</code>}<ArrowUpRight size={13} />
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
