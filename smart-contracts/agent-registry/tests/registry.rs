use concordium_smart_contract_testing::*;
use trialtrust_agent_registry::{Registration, Verification};

const OWNER: AccountAddress = AccountAddress([1; 32]);
const OTHER: AccountAddress = AccountAddress([2; 32]);
const CONTRACT: &str = "trialtrust_registry";
const ORIGINAL: Registration = Registration {
    signing_key: [3; 32],
    card_hash: [4; 32],
};
const ROTATED: Registration = Registration {
    signing_key: [5; 32],
    card_hash: [6; 32],
};

fn call(address: ContractAddress, name: &str, message: OwnedParameter) -> UpdateContractPayload {
    UpdateContractPayload {
        address,
        receive_name: OwnedReceiveName::new(format!("{CONTRACT}.{name}")).unwrap(),
        message,
        amount: Amount::zero(),
    }
}

fn verified(
    chain: &Chain,
    address: ContractAddress,
    owner: AccountAddress,
    registration: Registration,
) -> bool {
    let parameter = OwnedParameter::from_serial(&Verification {
        owner,
        registration,
    })
    .unwrap();
    let result = chain
        .contract_invoke(
            OTHER,
            Address::Account(OTHER),
            Energy::from(10000),
            call(address, "verify", parameter),
        )
        .unwrap();
    // The backend accepts the one-byte Concordium bool encoding.
    assert_eq!(result.return_value.len(), 1);
    result.parse_return_value().unwrap()
}

#[test]
fn owner_can_register_rotate_and_revoke_without_authorizing_another_account() {
    let mut chain = Chain::new();
    for account in [OWNER, OTHER] {
        chain.create_account(Account::new(account, Amount::from_ccd(1000)));
    }
    let module = module_load_v1("concordium-out/module.wasm.v1").unwrap();
    let deploy = chain
        .module_deploy_v1(Signer::with_one_key(), OWNER, module)
        .unwrap();
    let address = chain
        .contract_init(
            Signer::with_one_key(),
            OWNER,
            Energy::from(10000),
            InitContractPayload {
                mod_ref: deploy.module_reference,
                init_name: OwnedContractName::new(format!("init_{CONTRACT}")).unwrap(),
                param: OwnedParameter::empty(),
                amount: Amount::zero(),
            },
        )
        .unwrap()
        .contract_address;

    let update = |chain: &mut Chain, sender, name, parameter| {
        chain.contract_update(
            Signer::with_one_key(),
            sender,
            Address::Account(sender),
            Energy::from(10000),
            call(address, name, parameter),
        )
    };
    let original = OwnedParameter::from_serial(&ORIGINAL).unwrap();
    let rotated = OwnedParameter::from_serial(&ROTATED).unwrap();
    let owner_alias = OWNER.get_alias(42).unwrap();
    assert!(!verified(&chain, address, OWNER, ORIGINAL));
    assert!(update(&mut chain, OWNER, "register", OwnedParameter::empty()).is_err());
    update(&mut chain, OWNER, "register", original.clone()).unwrap();
    assert!(verified(&chain, address, OWNER, ORIGINAL));
    assert!(verified(&chain, address, owner_alias, ORIGINAL));
    assert!(!verified(
        &chain,
        address,
        OWNER,
        Registration {
            card_hash: [7; 32],
            ..ORIGINAL
        },
    ));
    assert!(update(&mut chain, owner_alias, "register", original.clone()).is_err());
    assert!(update(&mut chain, OTHER, "rotate", rotated.clone()).is_err());
    assert!(update(&mut chain, OTHER, "revoke", OwnedParameter::empty()).is_err());
    update(&mut chain, OTHER, "register", rotated.clone()).unwrap();
    assert!(verified(&chain, address, OWNER, ORIGINAL));
    assert!(!verified(&chain, address, OWNER, ROTATED));
    assert!(verified(&chain, address, OTHER, ROTATED));

    update(&mut chain, owner_alias, "rotate", rotated.clone()).unwrap();
    assert!(!verified(&chain, address, OWNER, ORIGINAL));
    assert!(verified(&chain, address, OWNER, ROTATED));
    update(&mut chain, OWNER, "revoke", OwnedParameter::empty()).unwrap();
    assert!(!verified(&chain, address, OWNER, ROTATED));
    assert!(verified(&chain, address, OTHER, ROTATED));
    assert!(update(&mut chain, OWNER, "rotate", rotated).is_err());
    assert!(update(&mut chain, OWNER, "register", original).is_err());
}
