#include "FootballGoal.h"
#include "FootballBall.h"
#include "FC28GameMode.h"
#include "Components/BoxComponent.h"
#include "Components/PrimitiveComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AFootballGoal::AFootballGoal()
{
    PrimaryActorTick.bCanEverTick = false;
    SceneRoot = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    SetRootComponent(SceneRoot);

    Trigger = CreateDefaultSubobject<UBoxComponent>(TEXT("GoalTrigger"));
    Trigger->SetupAttachment(SceneRoot);
    Trigger->SetBoxExtent(FVector(150.0f, 355.0f, 120.0f));
    Trigger->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
    Trigger->SetCollisionObjectType(ECC_WorldDynamic);
    Trigger->SetCollisionResponseToAllChannels(ECR_Ignore);
    Trigger->SetCollisionResponseToChannel(ECC_PhysicsBody, ECR_Overlap);
    Trigger->SetGenerateOverlapEvents(true);

    LeftPost = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LeftPost"));
    RightPost = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("RightPost"));
    Crossbar = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Crossbar"));
    for (UStaticMeshComponent* Part : {LeftPost.Get(), RightPost.Get(), Crossbar.Get()})
    {
        Part->SetupAttachment(SceneRoot);
        Part->SetCollisionProfileName(TEXT("BlockAll"));
        Part->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
        Part->SetGenerateOverlapEvents(false);
        static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
        if (CubeMesh.Succeeded()) Part->SetStaticMesh(CubeMesh.Object);
    }
    LeftPost->SetRelativeLocation(FVector(0, -366, 122));
    RightPost->SetRelativeLocation(FVector(0, 366, 122));
    Crossbar->SetRelativeLocation(FVector(0, 0, 244));
    LeftPost->SetRelativeScale3D(FVector(0.16f, 0.16f, 2.44f));
    RightPost->SetRelativeScale3D(FVector(0.16f, 0.16f, 2.44f));
    Crossbar->SetRelativeScale3D(FVector(0.16f, 7.32f, 0.16f));

    Trigger->OnComponentBeginOverlap.AddDynamic(this, &AFootballGoal::OnGoalBeginOverlap);
    Trigger->OnComponentEndOverlap.AddDynamic(this, &AFootballGoal::OnGoalEndOverlap);
}

void AFootballGoal::ConfigureGoal(const bool bInBlueScored, const float InInsideDirection)
{
    bBlueScored = bInBlueScored;
    InsideDirection = InInsideDirection;
    Trigger->SetRelativeLocation(FVector(InsideDirection * 130.0f, 0.0f, 122.0f));
}

void AFootballGoal::BeginPlay()
{
    Super::BeginPlay();
    UMaterialInterface* Base = LoadObject<UMaterialInterface>(nullptr,
        TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (!Base) Base = UMaterial::GetDefaultMaterial(MD_Surface);
    if (UMaterialInstanceDynamic* Dynamic = UMaterialInstanceDynamic::Create(Base, this))
    {
        Dynamic->SetVectorParameterValue(FName("Color"), FLinearColor(0.9f, 0.95f, 1.0f, 1.0f));
        LeftPost->SetMaterial(0, Dynamic);
        RightPost->SetMaterial(0, Dynamic);
        Crossbar->SetMaterial(0, Dynamic);
    }
}

void AFootballGoal::OnGoalBeginOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
    UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep, const FHitResult& SweepResult)
{
    if (bGoalTriggered || !Cast<AFootballBall>(OtherActor)) return;
    bGoalTriggered = true;
    if (AFC28GameMode* GameMode = Cast<AFC28GameMode>(GetWorld()->GetAuthGameMode()))
    {
        GameMode->RegisterGoal(bBlueScored);
    }
}

void AFootballGoal::OnGoalEndOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
    UPrimitiveComponent* OtherComp, int32 OtherBodyIndex)
{
    if (Cast<AFootballBall>(OtherActor)) bGoalTriggered = false;
}
